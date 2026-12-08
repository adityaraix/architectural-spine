import { createHash } from 'node:crypto';
import { db } from '../../db/client';

/** Saved answers older than this are ignored and replaced, so help never goes stale for long. */
export const CACHE_DAYS = 30;
/** The most answers kept per person; the least recently used go first. */
export const CACHE_MAX_PER_USER = 200;

export interface Cached<T> {
  payload: T;
  provider: string;
  model: string;
  savedAt: Date;
}

/** A key from everything that shapes the answer: which task, which version of its prompt, and the exact material sent. */
export function cacheKey(task: { name: string; version: number }, material: unknown): string {
  return createHash('sha256').update(JSON.stringify([task.name, task.version, material])).digest('hex');
}

export async function readCache<T>(userId: string, key: string): Promise<Cached<T> | null> {
  const row = await db.aiCache.findUnique({ where: { userId_cacheKey: { userId, cacheKey: key } } });
  if (!row) return null;
  if (Date.now() - row.createdAt.getTime() > CACHE_DAYS * 86_400_000) {
    await db.aiCache.delete({ where: { id: row.id } });
    return null;
  }
  await db.aiCache.update({ where: { id: row.id }, data: { hits: { increment: 1 }, lastUsedAt: new Date() } });
  return { payload: row.payload as T, provider: row.provider, model: row.model, savedAt: row.createdAt };
}

export async function writeCache(userId: string, task: string, key: string, payload: unknown, provider: string, model: string): Promise<void> {
  const now = new Date();
  await db.aiCache.upsert({
    where: { userId_cacheKey: { userId, cacheKey: key } },
    create: { userId, task, cacheKey: key, payload: payload as object, provider, model },
    update: { payload: payload as object, provider, model, hits: 0, createdAt: now, lastUsedAt: now },
  });
  const surplus = await db.aiCache.findMany({
    where: { userId },
    orderBy: { lastUsedAt: 'desc' },
    skip: CACHE_MAX_PER_USER,
    select: { id: true },
  });
  if (surplus.length > 0) await db.aiCache.deleteMany({ where: { id: { in: surplus.map((r) => r.id) } } });
}

/** Records that an answer came from the saved copy. Usage only, like every AI run; it costs no provider call. */
export async function recordCacheHit(userId: string, task: { name: string; version: number }): Promise<void> {
  await db.aiRun.create({
    data: { userId, task: task.name, promptVersion: task.version, provider: 'cache', model: 'saved', status: 'ok', latencyMs: 0 },
  });
}

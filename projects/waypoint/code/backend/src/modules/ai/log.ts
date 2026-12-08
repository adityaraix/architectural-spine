import { db } from '../../db/client';
import { NotFoundError } from '../../lib/errors';

/** Only this many saved prompts and replies are kept per person; the oldest go first. */
export const KEEP_LIMIT = 100;
export const KEEP_DAYS = 30;
const MAX_TEXT = 60_000;

const clip = (text: string) => (text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}\n…(cut off)` : text);

export interface Exchange {
  prompt: string;
  reply: string;
}

/** Whether this person asked to keep a copy of each prompt and reply, so they can compare models. Off unless they turn it on. */
export async function keepsContent(userId: string): Promise<boolean> {
  const profile = await db.profile.findUnique({ where: { userId }, select: { preferences: true } });
  return (profile?.preferences as { keepAiContent?: unknown } | null)?.keepAiContent === true;
}

export async function setKeepsContent(userId: string, keep: boolean): Promise<{ keep: boolean }> {
  const profile = await db.profile.findUnique({ where: { userId }, select: { preferences: true } });
  const preferences = { ...((profile?.preferences as Record<string, unknown> | null) ?? {}), keepAiContent: keep };
  await db.profile.upsert({ where: { userId }, create: { userId, preferences: preferences as object }, update: { preferences: preferences as object } });
  return { keep };
}

/** Saves the exact text of one run, if the person opted in. Never throws: a log problem must not fail an AI feature. */
export async function saveContent(userId: string, runId: string, system: string, exchanges: Exchange[]): Promise<void> {
  try {
    if (!(await keepsContent(userId))) return;
    await db.aiRunContent.create({
      data: { runId, userId, system: clip(system), exchanges: exchanges.map((e) => ({ prompt: clip(e.prompt), reply: clip(e.reply) })) },
    });
    const surplus = await db.aiRunContent.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip: KEEP_LIMIT, select: { runId: true } });
    const stale = { userId, createdAt: { lt: new Date(Date.now() - KEEP_DAYS * 86_400_000) } };
    await db.aiRunContent.deleteMany({ where: { OR: [{ runId: { in: surplus.map((r) => r.runId) } }, stale] } });
  } catch {
    // Keeping a copy is a convenience only.
  }
}

export async function listLog(userId: string, limit = 50) {
  const runs = await db.aiRun.findMany({
    where: { userId, provider: { not: 'cache' }, task: { not: 'ping' } },
    orderBy: { createdAt: 'desc' },
    take: Math.min(limit, 100),
    select: { id: true, task: true, promptVersion: true, provider: true, model: true, status: true, attempts: true, tokensIn: true, tokensOut: true, latencyMs: true, error: true, createdAt: true, content: { select: { runId: true } } },
  });
  return runs.map(({ content, ...run }) => ({ ...run, hasContent: content !== null }));
}

export async function getLogEntry(userId: string, id: string) {
  const run = await db.aiRun.findFirst({
    where: { id, userId },
    select: { id: true, task: true, promptVersion: true, provider: true, model: true, status: true, attempts: true, tokensIn: true, tokensOut: true, latencyMs: true, error: true, createdAt: true, content: true },
  });
  if (!run) throw new NotFoundError('AI run');
  const { content, ...meta } = run;
  return { ...meta, content: content ? { system: content.system, exchanges: content.exchanges as unknown as Exchange[] } : null };
}

export async function clearLogContent(userId: string): Promise<{ removed: number }> {
  const { count } = await db.aiRunContent.deleteMany({ where: { userId } });
  return { removed: count };
}

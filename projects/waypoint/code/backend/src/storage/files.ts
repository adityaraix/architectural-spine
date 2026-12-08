import type { Prisma } from '@prisma/client';
import { db } from '../db/client';
import { storage } from './index';

/**
 * Deletes matching file records and their bytes. Records cascade away when
 * their owner is deleted, but the bytes on disk would be left behind, so
 * every place that deletes something files can hang off calls this first.
 */
export async function deleteFilesWhere(where: Prisma.StoredFileWhereInput): Promise<number> {
  const files = await db.storedFile.findMany({ where, select: { id: true, storageKey: true } });
  for (const file of files) await storage.delete(file.storageKey).catch(() => undefined);
  if (files.length > 0) await db.storedFile.deleteMany({ where: { id: { in: files.map((f) => f.id) } } });
  return files.length;
}

export async function usageFor(userId: string) {
  const sum = await db.storedFile.aggregate({ where: { userId }, _sum: { size: true }, _count: { _all: true } });
  return { bytes: sum._sum.size ?? 0, count: sum._count._all };
}

const ORPHAN_GRACE_MS = 10 * 60 * 1000;
const PARTIAL_GRACE_MS = 60 * 60 * 1000;

/**
 * Removes bytes no record points to (left by a crash between writing a file
 * and recording it, or by anything that deleted rows without going through
 * deleteFilesWhere), plus abandoned half-uploads. Recent files are spared so
 * an upload in flight is never swept.
 */
export async function sweepStorage(now: number = Date.now()): Promise<{ removed: number }> {
  const [onDisk, rows] = await Promise.all([storage.list(), db.storedFile.findMany({ select: { storageKey: true } })]);
  const known = new Set(rows.map((r) => r.storageKey));
  let removed = 0;
  for (const entry of onDisk) {
    const age = now - entry.modifiedMs;
    if (entry.partial ? age > PARTIAL_GRACE_MS : !known.has(entry.key) && age > ORPHAN_GRACE_MS) {
      await storage.delete(entry.key).catch(() => undefined);
      removed += 1;
    }
  }
  return { removed };
}

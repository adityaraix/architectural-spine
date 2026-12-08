import type { ContextKind, ContextRefType } from '@prisma/client';
import { defaultExpiry, isActive } from '../../engine/context';
import { db } from '../../db/client';
import { AppError, NotFoundError, ValidationError } from '../../lib/errors';
import { invalidateTodaySuggestions } from '../../engine/run';
import { assertSpaceOwned } from '../spaces/service';
import { uniqueSlug } from '../concepts/service';

const MAX_ACTIVE = 20;
const KIND_ORDER: Record<ContextKind, number> = { priority: 0, focus: 1, avoid: 2, curious: 3 };

type Row = Awaited<ReturnType<typeof db.contextItem.findFirstOrThrow>>;

/** What the UI needs: the item plus the title of whatever it points at. */
async function present(userId: string, rows: Row[]) {
  const conceptIds = rows.filter((r) => r.refType === 'concept' || r.refType === 'area').map((r) => r.refId!);
  const projectIds = rows.filter((r) => r.refType === 'project').map((r) => r.refId!);
  const [concepts, projects] = await Promise.all([
    conceptIds.length ? db.concept.findMany({ where: { userId, id: { in: conceptIds } }, select: { id: true, title: true } }) : [],
    projectIds.length ? db.project.findMany({ where: { userId, id: { in: projectIds } }, select: { id: true, title: true } }) : [],
  ]);
  const titles = new Map([...concepts, ...projects].map((x) => [x.id, x.title]));
  return rows.map((row) => ({
    id: row.id,
    spaceId: row.spaceId,
    kind: row.kind,
    text: row.text,
    refType: row.refType,
    refId: row.refId,
    refTitle: row.refId ? (titles.get(row.refId) ?? null) : null,
    expiresAt: row.expiresAt,
    clearedAt: row.clearedAt,
    createdAt: row.createdAt,
  }));
}

export async function listActive(userId: string, spaceId: string) {
  const rows = await db.contextItem.findMany({ where: { userId, spaceId, clearedAt: null }, orderBy: { createdAt: 'asc' } });
  const active = rows.filter((r) => isActive(r)).sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.createdAt.getTime() - b.createdAt.getTime());
  return present(userId, active);
}

/** Items that have expired or been cleared in the last 60 days, for the weekly review. */
export async function listHistory(userId: string, spaceId: string) {
  const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const rows = await db.contextItem.findMany({ where: { userId, spaceId, createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 100 });
  return present(userId, rows.filter((r) => !isActive(r)));
}

async function resolveRef(userId: string, spaceId: string, refType: ContextRefType, refId: string): Promise<string> {
  if (refType === 'project') {
    const project = await db.project.findFirst({ where: { id: refId, userId, spaceId }, select: { title: true } });
    if (!project) throw new NotFoundError('Project');
    return project.title;
  }
  const concept = await db.concept.findFirst({ where: { id: refId, userId, spaceId }, select: { title: true, kind: true } });
  if (!concept) throw new NotFoundError('Concept');
  if (refType === 'area' && concept.kind !== 'area') throw new ValidationError('That concept is not an area');
  return concept.title;
}

export interface CreateContextInput {
  userId: string;
  spaceId: string;
  kind: ContextKind;
  text: string;
  refType?: ContextRefType;
  refId?: string;
  expiresAt?: string;
}

export async function createContextItem(input: CreateContextInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  const active = await listActive(input.userId, input.spaceId);
  if (active.length >= MAX_ACTIVE) throw new AppError(`You already have ${MAX_ACTIVE} active items. Clear some first.`, 409, 'too_many_context_items');

  const refTitle = input.refType && input.refId ? await resolveRef(input.userId, input.spaceId, input.refType, input.refId) : null;
  const row = await db.contextItem.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      kind: input.kind,
      text: input.text || refTitle || '',
      refType: input.refType,
      refId: input.refId,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : defaultExpiry(input.kind),
    },
  });
  await invalidateTodaySuggestions(input.userId, input.spaceId);
  return (await present(input.userId, [row]))[0];
}

async function getOwned(userId: string, id: string) {
  const row = await db.contextItem.findFirst({ where: { id, userId } });
  if (!row) throw new NotFoundError('Context item');
  return row;
}

export async function updateContextItem(userId: string, id: string, input: { text?: string; expiresAt?: string }) {
  await getOwned(userId, id);
  const row = await db.contextItem.update({
    where: { id },
    data: { text: input.text, expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined },
  });
  await invalidateTodaySuggestions(userId, row.spaceId);
  return (await present(userId, [row]))[0];
}

/** Clearing keeps the row (it still shows in the weekly review); it just stops having any effect. */
export async function clearContextItem(userId: string, id: string) {
  const row = await getOwned(userId, id);
  await db.contextItem.update({ where: { id }, data: { clearedAt: new Date() } });
  await invalidateTodaySuggestions(userId, row.spaceId);
}

export async function clearAll(userId: string, spaceId: string) {
  await assertSpaceOwned(userId, spaceId);
  const result = await db.contextItem.updateMany({ where: { userId, spaceId, clearedAt: null }, data: { clearedAt: new Date() } });
  await invalidateTodaySuggestions(userId, spaceId);
  return { cleared: result.count };
}

/**
 * Current state never becomes long-term memory by itself. This is the
 * deliberate step: a "curious about..." note becomes a real concept, and the
 * item is cleared because it has done its job.
 */
export async function convertToConcept(userId: string, id: string) {
  const item = await getOwned(userId, id);
  if (item.kind !== 'curious') throw new ValidationError('Only a "curious" item can become a concept');
  if (item.refId) throw new ValidationError('This item already points at something in your map');
  const title = item.text.slice(0, 200);
  const concept = await db.$transaction(async (tx) => {
    const created = await tx.concept.create({
      data: {
        userId,
        spaceId: item.spaceId,
        title,
        slug: await uniqueSlug(item.spaceId, title || 'concept'),
        kind: 'concept',
        originType: 'context_item',
        originId: item.id,
      },
    });
    await tx.contextItem.update({ where: { id }, data: { clearedAt: new Date() } });
    return created;
  });
  await invalidateTodaySuggestions(userId, item.spaceId);
  return concept;
}

import type { Feeling, SessionKind } from '@prisma/client';
import { db } from '../../db/client';
import { NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { recomputeEngagement } from './engagement';

export interface LogSessionInput {
  userId: string;
  spaceId: string;
  kind: SessionKind;
  activityId?: string;
  projectId?: string;
  minutes: number;
  feeling?: Feeling;
  note?: string;
  occurredAt?: string;
  conceptIds: string[];
  metadata: Record<string, string | number | boolean>;
}

async function assertActivityOwned(userId: string, id: string) {
  const row = await db.activity.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw new NotFoundError('Activity');
}

async function assertProjectOwned(userId: string, id: string) {
  const row = await db.project.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw new NotFoundError('Project');
}

async function assertConceptsOwned(userId: string, ids: string[]) {
  if (ids.length === 0) return;
  const unique = [...new Set(ids)];
  const count = await db.concept.count({ where: { id: { in: unique }, userId } });
  if (count !== unique.length) throw new NotFoundError('Concept');
}

/**
 * Logs what the user actually did and updates each linked concept's
 * engagement cache (lastEngagedAt, engagementCount, lastFeeling,
 * lastSessionKind) in the same transaction. This cache is a read-path
 * shortcut for the future recommendation engine, not the source of truth --
 * it's derived entirely from sessions and can be rebuilt from them if it
 * ever drifts (see IMPLEMENTATION_PLAN.md §14.5).
 */
export async function logSession(input: LogSessionInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  if (input.activityId) await assertActivityOwned(input.userId, input.activityId);
  if (input.projectId) await assertProjectOwned(input.userId, input.projectId);
  await assertConceptsOwned(input.userId, input.conceptIds);

  const occurredAt = input.occurredAt ? new Date(input.occurredAt) : new Date();

  return db.$transaction(async (tx) => {
    const session = await tx.practiceSession.create({
      data: {
        userId: input.userId,
        spaceId: input.spaceId,
        kind: input.kind,
        activityId: input.activityId,
        projectId: input.projectId,
        minutes: input.minutes,
        feeling: input.feeling,
        note: input.note,
        metadata: input.metadata,
        occurredAt,
        sessionConcepts: {
          create: [...new Set(input.conceptIds)].map((conceptId) => ({ conceptId })),
        },
      },
      include: { sessionConcepts: { include: { concept: true } } },
    });

    await recomputeEngagement(tx, input.userId, input.conceptIds);

    return session;
  });
}

export interface ListSessionsFilters {
  spaceId?: string;
  projectId?: string;
  /** Only sessions that involved this topic. */
  conceptId?: string;
  limit: number;
  /** Only sessions that happened before this moment (paging back through history). */
  before?: string;
}

export async function listSessions(userId: string, filters: ListSessionsFilters) {
  return db.practiceSession.findMany({
    where: {
      userId,
      spaceId: filters.spaceId,
      projectId: filters.projectId,
      sessionConcepts: filters.conceptId ? { some: { conceptId: filters.conceptId } } : undefined,
      occurredAt: filters.before ? { lt: new Date(filters.before) } : undefined,
    },
    include: { sessionConcepts: { include: { concept: true } } },
    orderBy: { occurredAt: 'desc' },
    take: filters.limit,
  });
}

/** Just when, how long and what kind, for the last `days` days: enough to draw an activity grid, nothing private. */
export async function activitySince(userId: string, filters: { spaceId?: string; days: number }) {
  const since = new Date(Date.now() - filters.days * 86_400_000);
  const rows = await db.practiceSession.findMany({
    where: { userId, spaceId: filters.spaceId, occurredAt: { gte: since } },
    select: { occurredAt: true, minutes: true, kind: true },
    orderBy: { occurredAt: 'asc' },
    take: 5000,
  });
  return rows;
}

export async function deleteSession(userId: string, id: string) {
  const existing = await db.practiceSession.findFirst({ where: { id, userId }, include: { sessionConcepts: true } });
  if (!existing) throw new NotFoundError('Session');
  await db.$transaction(async (tx) => {
    await tx.practiceSession.delete({ where: { id } });
    // The engagement cache is derived from sessions, so it follows them.
    await recomputeEngagement(tx, userId, existing.sessionConcepts.map((sc) => sc.conceptId));
  });
}

export interface UpdateSessionInput {
  kind?: SessionKind;
  minutes?: number;
  feeling?: Feeling | null;
  note?: string | null;
  occurredAt?: string;
  conceptIds?: string[];
  metadata?: Record<string, string | number | boolean>;
}

/**
 * Corrects a logged session. The space, project and the activity it came from
 * stay as they were; everything about what happened can change. Concepts
 * that gained or lost the session have their engagement cache rebuilt.
 */
export async function updateSession(userId: string, id: string, input: UpdateSessionInput) {
  const existing = await db.practiceSession.findFirst({ where: { id, userId }, include: { sessionConcepts: true } });
  if (!existing) throw new NotFoundError('Session');
  if (input.conceptIds) await assertConceptsOwned(userId, input.conceptIds);

  return db.$transaction(async (tx) => {
    const before = existing.sessionConcepts.map((sc) => sc.conceptId);
    const after = input.conceptIds ? [...new Set(input.conceptIds)] : before;

    if (input.conceptIds) {
      await tx.sessionConcept.deleteMany({ where: { sessionId: id } });
      await tx.sessionConcept.createMany({ data: after.map((conceptId) => ({ sessionId: id, conceptId })) });
    }

    const updated = await tx.practiceSession.update({
      where: { id },
      data: {
        kind: input.kind,
        minutes: input.minutes,
        feeling: input.feeling,
        note: input.note,
        metadata: input.metadata,
        occurredAt: input.occurredAt ? new Date(input.occurredAt) : undefined,
      },
      include: { sessionConcepts: { include: { concept: true } } },
    });

    await recomputeEngagement(tx, userId, [...before, ...after]);
    return updated;
  });
}

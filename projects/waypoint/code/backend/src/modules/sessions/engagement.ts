import type { Feeling, Prisma } from '@prisma/client';

export interface SessionFacts {
  occurredAt: Date;
  feeling: Feeling | null;
  kind: string;
}

export interface EngagementSummary {
  engagementCount: number;
  lastEngagedAt: Date | null;
  lastFeeling: Feeling | null;
  lastSessionKind: string | null;
}

/**
 * The per-concept engagement cache, derived purely from the sessions that
 * touch the concept. "Last" means the most recent by when it happened, not
 * by when it was entered, so back-dating or editing a session can't leave
 * the cache describing the wrong one.
 */
export function summarizeEngagement(sessions: SessionFacts[]): EngagementSummary {
  if (sessions.length === 0) return { engagementCount: 0, lastEngagedAt: null, lastFeeling: null, lastSessionKind: null };
  const latest = sessions.reduce((a, b) => (b.occurredAt.getTime() >= a.occurredAt.getTime() ? b : a));
  return {
    engagementCount: sessions.length,
    lastEngagedAt: latest.occurredAt,
    lastFeeling: latest.feeling,
    lastSessionKind: latest.kind,
  };
}

/** Rebuilds the cache for the given concepts from their sessions. Call inside the transaction that changed them. */
export async function recomputeEngagement(tx: Prisma.TransactionClient, userId: string, conceptIds: string[]): Promise<void> {
  for (const conceptId of new Set(conceptIds)) {
    const rows = await tx.sessionConcept.findMany({
      where: { conceptId, session: { userId } },
      select: { session: { select: { occurredAt: true, feeling: true, kind: true } } },
    });
    await tx.concept.updateMany({
      where: { id: conceptId, userId },
      data: summarizeEngagement(rows.map((r) => r.session)),
    });
  }
}

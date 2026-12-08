import { db } from '../../db/client';
import { buildDigest } from '../../engine/digest';
import { daysAgo } from '../../lib/dates';

/** The last-7-days summary for a space. Shared by the Week page and the companion, so both say the same thing. */
export async function computeDigest(userId: string, spaceId: string) {
  const [profile, sessions, creationsThisWeek, concepts] = await Promise.all([
    db.profile.findUnique({ where: { userId } }),
    db.practiceSession.findMany({
      where: { userId, spaceId, occurredAt: { gte: daysAgo(14) } },
      include: { sessionConcepts: true },
    }),
    db.creation.count({ where: { userId, spaceId, createdAt: { gte: daysAgo(7) } } }),
    db.concept.findMany({ where: { userId, spaceId }, select: { id: true, title: true } }),
  ]);

  return buildDigest({
    sessions: sessions.map((s) => ({
      occurredAt: s.occurredAt,
      kind: s.kind,
      minutes: s.minutes,
      feeling: s.feeling,
      conceptIds: s.sessionConcepts.map((sc) => sc.conceptId),
    })),
    creationsThisWeek,
    conceptTitles: new Map(concepts.map((c) => [c.id, c.title])),
    timezone: profile?.timezone ?? 'UTC',
  });
}

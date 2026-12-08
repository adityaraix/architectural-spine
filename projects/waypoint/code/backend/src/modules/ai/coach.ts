import { coachTask, type CoachFacts, type CoachInsight } from '../../ai/tasks/coach';
import { db } from '../../db/client';
import { localDateString } from '../../lib/dates';
import { computeDigest } from '../digest/service';
import { readProfile } from '../spaces/profile';
import { assertSpaceOwned } from '../spaces/service';
import { cacheKey, readCache, recordCacheHit, writeCache } from './cache';
import { runTaskManual, type Manual, type PromptBundle } from './service';

export type CoachResult =
  | { manualPrompt: PromptBundle }
  | { insight: CoachInsight; provider: string; model: string; cached?: { savedAt: string } };

async function currentStreak(userId: string, spaceId: string, timezone: string): Promise<number> {
  const rows = await db.practiceSession.findMany({
    where: { userId, spaceId, occurredAt: { gte: new Date(Date.now() - 400 * 86_400_000) } },
    select: { occurredAt: true },
  });
  const days = new Set(rows.map((r) => localDateString(timezone, r.occurredAt)));
  let streak = 0;
  // Not having practised yet today does not break a streak.
  let offset = days.has(localDateString(timezone)) ? 0 : 1;
  while (days.has(localDateString(timezone, new Date(Date.now() - offset * 86_400_000)))) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

/** The facts the coach may talk about: counts and titles from the person's own log, nothing else. */
export async function gatherCoachFacts(userId: string, spaceId: string): Promise<CoachFacts> {
  await assertSpaceOwned(userId, spaceId);
  const space = await db.space.findFirstOrThrow({ where: { id: spaceId, userId }, select: { name: true, settings: true } });
  const [profile, digest] = await Promise.all([db.profile.findUnique({ where: { userId } }), computeDigest(userId, spaceId)]);
  const learner = readProfile(space.settings);
  return {
    space: space.name,
    goal: learner?.goal ?? null,
    level: learner?.level ?? null,
    streak: await currentStreak(userId, spaceId, profile?.timezone ?? 'UTC'),
    thisWeek: { sessions: digest.totals.sessions, minutes: digest.totals.minutes, activeDays: digest.totals.activeDays },
    lastWeek: digest.previous,
    byKind: digest.byKind.map((k) => ({ kind: k.kind, minutes: k.minutes })),
    hardTopics: digest.struggles.slice(0, 3).map((s) => s.title),
    topTopics: digest.topConcepts.slice(0, 3).map((c) => c.title),
    creationsThisWeek: digest.totals.creations,
  };
}

async function keyFor(userId: string, spaceId: string) {
  const profile = await db.profile.findUnique({ where: { userId } });
  return cacheKey(coachTask, { spaceId, day: localDateString(profile?.timezone ?? 'UTC') });
}

/** Today's saved insight for this space, if one was already asked for. Never calls the AI. */
export async function savedCoachInsight(userId: string, spaceId: string) {
  await assertSpaceOwned(userId, spaceId);
  const saved = await readCache<CoachInsight>(userId, await keyFor(userId, spaceId));
  return saved ? { insight: saved.payload, provider: saved.provider, model: saved.model, cached: { savedAt: saved.savedAt.toISOString() } } : null;
}

/**
 * Asks the connected AI for a short judgement of the week. One answer is kept per space per day, so opening
 * Home never costs a call; the person asks, and can ask again. Only counts and titles from their own log are sent.
 */
export async function coachInsight(userId: string, request: { spaceId: string; manual?: Manual; fresh?: boolean }, signal?: AbortSignal): Promise<CoachResult> {
  const key = await keyFor(userId, request.spaceId);
  if (!request.manual && !request.fresh) {
    const saved = await readCache<CoachInsight>(userId, key);
    if (saved) {
      await recordCacheHit(userId, coachTask);
      return { insight: saved.payload, provider: saved.provider, model: saved.model, cached: { savedAt: saved.savedAt.toISOString() } };
    }
  }

  const facts = await gatherCoachFacts(userId, request.spaceId);
  const outcome = await runTaskManual(userId, coachTask, { facts }, request.manual, signal);
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  if (!request.manual) await writeCache(userId, coachTask.name, key, outcome.object, outcome.provider, outcome.model);
  return { insight: outcome.object, provider: outcome.provider, model: outcome.model };
}

import type { Intent } from '@prisma/client';
import { db } from '../db/client';
import { daysAgo, localDateString } from '../lib/dates';
import { generateCandidates } from './candidates';
import { scoreCandidates } from './scoring';
import { selectCandidates } from './select';
import { gatherState } from './state';
import { deriveSessionSignals, HISTORY_LOOKBACK_DAYS } from './signals';
import { suggestStatusTransitions } from './status';
import type { ScoredCandidate } from './types';

export const ENGINE_VERSION = '0.1.0';

async function getTodayEngineActivities(userId: string, spaceId: string, intent: Intent, localDate: string) {
  return db.activity.findMany({
    where: {
      userId,
      spaceId,
      source: 'engine',
      suggestedFor: localDate,
      status: { in: ['suggested', 'accepted'] },
      recommendationRun: { intent },
    },
    include: { activityConcepts: { include: { concept: true } } },
    orderBy: { createdAt: 'asc' },
  });
}

async function persistSelection(
  userId: string,
  spaceId: string,
  intent: Intent,
  minutes: number,
  localDate: string,
  scored: ScoredCandidate[],
  selected: ScoredCandidate[],
) {
  const run = await db.recommendationRun.create({
    data: {
      userId,
      spaceId,
      localDate,
      intent,
      minutes,
      engineVersion: ENGINE_VERSION,
      // Cast: RecommendationCandidate[] is structurally a JSON array: Prisma
      // wants InputJsonValue, and ScoredCandidate satisfies that shape.
      candidates: scored as unknown as object[],
    },
  });

  const activities = [];
  for (const candidate of selected) {
    const activity = await db.activity.create({
      data: {
        userId,
        spaceId,
        type: candidate.type,
        tier: candidate.tier,
        title: candidate.title,
        instructionsMd: candidate.instructionsMd,
        reason: candidate.reason,
        estimatedMinutes: candidate.estimatedMinutes,
        projectId: candidate.projectId,
        status: 'suggested',
        source: 'engine',
        recommendationRunId: run.id,
        suggestedFor: localDate,
        activityConcepts: { create: candidate.conceptIds.map((conceptId) => ({ conceptId })) },
      },
      include: { activityConcepts: { include: { concept: true } } },
    });
    activities.push(activity);
  }

  return activities;
}

export interface TodayOptions {
  userId: string;
  spaceId: string;
  intent: Intent;
  minutes: number;
  timezone: string;
}

/**
 * The main entry point: reuses today's already-suggested activities for this
 * intent if any are still active, otherwise runs the full pipeline and
 * persists a fresh selection. "Show another" works by having the caller
 * skip/dismiss the current activities first (see the activities module) --
 * once none remain active, the next call here naturally regenerates,
 * already aware of that skip through the fatigue/repetition signals.
 */
export async function getTodayActivities(options: TodayOptions) {
  const localDate = localDateString(options.timezone);

  const existing = await getTodayEngineActivities(options.userId, options.spaceId, options.intent, localDate);
  if (existing.length > 0) return existing;

  const state = await gatherState(options.userId, options.spaceId);
  const candidates = generateCandidates(state);
  const scored = scoreCandidates(candidates, options.intent, localDate);
  const selected = selectCandidates(scored, options.intent, options.minutes);

  if (selected.length === 0) return [];

  return persistSelection(options.userId, options.spaceId, options.intent, options.minutes, localDate, scored, selected);
}

/** Proposed concept status changes, based on the last 90 days of sessions. Never applied automatically. */
export async function getStatusSuggestions(userId: string, spaceId: string) {
  const [concepts, sessions] = await Promise.all([
    db.concept.findMany({ where: { userId, spaceId, kind: { not: 'area' }, engagementCount: { gt: 0 } } }),
    db.practiceSession.findMany({
      where: { userId, spaceId, occurredAt: { gte: daysAgo(HISTORY_LOOKBACK_DAYS) } },
      include: { sessionConcepts: true },
    }),
  ]);

  const { sessionHistory } = deriveSessionSignals(
    sessions.map((session) => ({
      kind: session.kind,
      minutes: session.minutes,
      feeling: session.feeling,
      occurredAt: session.occurredAt,
      conceptIds: session.sessionConcepts.map((sc) => sc.conceptId),
    })),
  );

  return suggestStatusTransitions(concepts, sessionHistory);
}

/**
 * Today's suggestions are cached for the day. When something that should
 * change them (the user's context) changes, throw away the ones nobody has
 * acted on so the next visit regenerates them. Anything accepted, done,
 * skipped or dismissed stays: that is the user's history. Runs left with no
 * activities are removed too, so a regenerated list isn't penalised for
 * "repeating" suggestions that were never really shown.
 */
export async function invalidateTodaySuggestions(userId: string, spaceId: string) {
  const stale = await db.activity.findMany({
    where: { userId, spaceId, source: 'engine', status: 'suggested' },
    select: { id: true, recommendationRunId: true },
  });
  if (stale.length === 0) return;
  await db.activity.deleteMany({ where: { id: { in: stale.map((a) => a.id) } } });

  const runIds = [...new Set(stale.map((a) => a.recommendationRunId).filter((id): id is string => id !== null))];
  for (const runId of runIds) {
    if ((await db.activity.count({ where: { recommendationRunId: runId } })) === 0) {
      await db.recommendationRun.delete({ where: { id: runId } }).catch(() => undefined);
    }
  }
}

/**
 * What the engine would suggest right now, without saving anything. The
 * companion reads this so it talks about the same suggestions Today shows,
 * but asking it a question must not create activities or runs.
 */
export async function previewSuggestions(userId: string, spaceId: string, intent: Intent, minutes: number, timezone: string) {
  const localDate = localDateString(timezone);
  const state = await gatherState(userId, spaceId);
  const scored = scoreCandidates(generateCandidates(state), intent, localDate);
  return selectCandidates(scored, intent, minutes);
}

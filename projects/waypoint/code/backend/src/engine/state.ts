import type { Concept, ConceptLink, Project, ProjectConcept } from '@prisma/client';
import { db } from '../db/client';
import { daysAgo } from '../lib/dates';
import { deriveSessionSignals, HISTORY_LOOKBACK_DAYS } from './signals';
import { isActive, resolveContext, type ContextEffects, type ContextItemLite } from './context';
import type { KindStat } from './balance';
import { alreadyKnown, KNOWN_DAYS, SKIP_LOOKBACK_DAYS, type FeedbackEvent } from './feedback';
import { readProfile, type LearnerProfile } from '../modules/spaces/profile';
import type { HistoryEntry } from './status';
import type { ScoredCandidate } from './types';

const FATIGUE_LOOKBACK_DAYS = 3;
const REPETITION_LOOKBACK_DAYS = 2;
const DISMISS_BLOCK_DAYS = 30;

export interface EngineState {
  concepts: Concept[];
  links: ConceptLink[];
  activeProjects: Array<Project & { projectConcepts: ProjectConcept[] }>;
  /** conceptId -> number of sessions touching it in the last 14 days. */
  recentSessionCounts: Map<string, number>;
  /** conceptId -> its sessions over the last 90 days (feeds status suggestions). */
  sessionHistory: Map<string, HistoryEntry[]>;
  /** session kind -> count and average minutes over 90 days (feeds learned estimates). */
  kindStats: Map<string, KindStat>;
  /** session kind -> minutes in the last 14 days (feeds the consume/produce check). */
  recentMinutesByKind: Map<string, number>;
  /** conceptId -> parent area's concept id, via a part_of link. */
  parentArea: Map<string, string>;
  /** conceptId -> count of activities skipped/dismissed in the last 3 days that named it. */
  recentFatigue: Map<string, number>;
  /** candidate keys selected by a run in the last 2 days (for the repetition penalty). */
  recentlyShownKeys: Set<string>;
  /** conceptId -> title of an active goal it supports. */
  goalByConcept: Map<string, string>;
  /** projectId -> title of an active goal it serves. */
  goalByProject: Map<string, string>;
  /** conceptId -> number of saved resources not yet set aside (status != done_for_now). */
  openResourceCounts: Map<string, number>;
  /** What the user said matters right now, resolved to concepts and projects (see engine/context.ts). */
  context: ContextEffects;
  /** concepts named by a "not interested" (dismissed) activity in the last 30 days -- hard-excluded, not just penalized. */
  blockedConceptIds: Set<string>;
  /** concepts the person said they already know (last 60 days): learning and exploring them is not suggested. */
  alreadyKnownIds: Set<string>;
  /** Why recent suggestions were skipped or dismissed (last 60 days). Read by engine/feedback.ts. */
  feedbackEvents: FeedbackEvent[];
  /** activity type -> how many of that type were skipped or dismissed in the last 21 days. */
  skipsByType: Map<string, number>;
  /** conceptId -> sessions of each kind over the last 90 days. */
  kindCounts: Map<string, Record<string, number>>;
  /** What the person said about themselves when setting the space up, if anything. */
  profile: LearnerProfile | undefined;
}

export async function gatherState(userId: string, spaceId: string): Promise<EngineState> {
  const [concepts, links, activeProjects, recentSessions, recentActivities, dismissedActivities, recentRuns, activeGoals, openResources, contextRows, space, feedbackRows, skippedRows] =
    await Promise.all([
      db.concept.findMany({ where: { userId, spaceId } }),
      db.conceptLink.findMany({ where: { userId } }),
      db.project.findMany({
        where: { userId, spaceId, status: 'active' },
        include: { projectConcepts: true },
      }),
      db.practiceSession.findMany({
        where: { userId, spaceId, occurredAt: { gte: daysAgo(HISTORY_LOOKBACK_DAYS) } },
        include: { sessionConcepts: true },
      }),
      db.activity.findMany({
        where: {
          userId,
          spaceId,
          status: { in: ['skipped', 'dismissed'] },
          updatedAt: { gte: daysAgo(FATIGUE_LOOKBACK_DAYS) },
        },
        include: { activityConcepts: true },
      }),
      db.activity.findMany({
        where: { userId, spaceId, status: 'dismissed', updatedAt: { gte: daysAgo(DISMISS_BLOCK_DAYS) } },
        include: { activityConcepts: true },
      }),
      db.recommendationRun.findMany({
        where: { userId, spaceId, createdAt: { gte: daysAgo(REPETITION_LOOKBACK_DAYS) } },
        select: { candidates: true },
      }),
      db.goal.findMany({
        where: { userId, spaceId, status: 'active' },
        include: { goalConcepts: true, goalProjects: true },
      }),
      db.resourceConcept.findMany({
        where: { resource: { userId, spaceId, status: { not: 'done_for_now' } } },
        select: { conceptId: true },
      }),
      db.contextItem.findMany({ where: { userId, spaceId, clearedAt: null } }),
      db.space.findFirst({ where: { id: spaceId, userId }, select: { settings: true } }),
      db.activity.findMany({
        where: { userId, spaceId, feedbackReason: { not: null }, updatedAt: { gte: daysAgo(KNOWN_DAYS) } },
        include: { activityConcepts: true },
      }),
      db.activity.findMany({
        where: { userId, spaceId, status: { in: ['skipped', 'dismissed'] }, updatedAt: { gte: daysAgo(SKIP_LOOKBACK_DAYS) } },
        select: { type: true },
      }),
    ]);

  const { recentSessionCounts, sessionHistory, kindStats, recentMinutesByKind, kindCounts } = deriveSessionSignals(
    recentSessions.map((session) => ({
      kind: session.kind,
      minutes: session.minutes,
      feeling: session.feeling,
      occurredAt: session.occurredAt,
      conceptIds: session.sessionConcepts.map((sc) => sc.conceptId),
    })),
  );

  const goalByConcept = new Map<string, string>();
  const goalByProject = new Map<string, string>();
  for (const goal of activeGoals) {
    for (const gc of goal.goalConcepts) if (!goalByConcept.has(gc.conceptId)) goalByConcept.set(gc.conceptId, goal.title);
    for (const gp of goal.goalProjects) if (!goalByProject.has(gp.projectId)) goalByProject.set(gp.projectId, goal.title);
  }

  const openResourceCounts = new Map<string, number>();
  for (const rc of openResources) openResourceCounts.set(rc.conceptId, (openResourceCounts.get(rc.conceptId) ?? 0) + 1);

  const parentArea = new Map<string, string>();
  for (const link of links) {
    if (link.type === 'part_of') parentArea.set(link.fromConceptId, link.toConceptId);
  }

  const recentFatigue = new Map<string, number>();
  for (const activity of recentActivities) {
    for (const ac of activity.activityConcepts) {
      recentFatigue.set(ac.conceptId, (recentFatigue.get(ac.conceptId) ?? 0) + 1);
    }
  }

  const recentlyShownKeys = new Set<string>();
  for (const run of recentRuns) {
    const candidates = Array.isArray(run.candidates) ? (run.candidates as unknown as ScoredCandidate[]) : [];
    for (const candidate of candidates) {
      if (candidate.selected) recentlyShownKeys.add(candidate.key);
    }
  }

  const blockedConceptIds = new Set<string>();
  for (const activity of dismissedActivities) {
    for (const ac of activity.activityConcepts) blockedConceptIds.add(ac.conceptId);
  }

  const feedbackEvents: FeedbackEvent[] = feedbackRows.map((a) => ({
    conceptIds: a.activityConcepts.map((ac) => ac.conceptId),
    reason: a.feedbackReason!,
    type: a.type,
    at: a.updatedAt,
  }));
  const skipsByType = new Map<string, number>();
  for (const row of skippedRows) skipsByType.set(row.type, (skipsByType.get(row.type) ?? 0) + 1);

  const contextItems: ContextItemLite[] = contextRows
    .filter((row) => isActive(row))
    .map((row) => ({ id: row.id, kind: row.kind, text: row.text, refType: row.refType, refId: row.refId }));
  const context = resolveContext(
    contextItems,
    concepts.map((c) => ({ id: c.id, title: c.title, summary: c.summary })),
    activeProjects.map((p) => ({ id: p.id, conceptIds: p.projectConcepts.map((pc) => pc.conceptId) })),
    parentArea,
  );

  return {
    concepts,
    links,
    activeProjects,
    recentSessionCounts,
    sessionHistory,
    kindStats,
    recentMinutesByKind,
    parentArea,
    goalByConcept,
    goalByProject,
    openResourceCounts,
    context,
    recentFatigue,
    recentlyShownKeys,
    blockedConceptIds,
    alreadyKnownIds: alreadyKnown(feedbackEvents),
    feedbackEvents,
    skipsByType,
    kindCounts,
    profile: readProfile(space?.settings),
  };
}

import { companionTask, resolveActions, type CompanionSnapshot, type ResolvedAction } from '../../ai/tasks/companion';
import { db } from '../../db/client';
import { previewSuggestions } from '../../engine/run';
import { daysBetween } from '../../lib/dates';
import { packForDomain } from '../../packs';
import { computeDigest } from '../digest/service';
import { listActive as listActiveContext } from '../context/service';
import { assertSpaceOwned } from '../spaces/service';
import { runTaskManual, type Manual, type PromptBundle } from './service';

const MAX_CONCEPTS = 30;
const MAX_SUGGESTIONS = 5;

export interface CompanionRequest {
  spaceId: string;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  manual?: Manual;
}

export type CompanionResult =
  | { manualPrompt: PromptBundle }
  | { reply: string; actions: ResolvedAction[]; provider: string; model: string };

/**
 * The facts the companion is allowed to talk about. Read-only: gathering them
 * creates nothing. Concepts and suggestions get short aliases (c1, s1) so the
 * model can point at them without ever handling a real id.
 */
async function buildSnapshot(userId: string, spaceId: string) {
  const [profile, space] = await Promise.all([
    db.profile.findUnique({ where: { userId } }),
    db.space.findFirstOrThrow({ where: { id: spaceId, userId }, select: { name: true, domainKey: true } }),
  ]);
  const minutes = profile?.dailyMinutes ?? 30;

  const [selected, goals, context, projects, week, reflections, recentReflection, hard, recent] = await Promise.all([
    previewSuggestions(userId, spaceId, 'for_you', minutes, profile?.timezone ?? 'UTC'),
    db.goal.findMany({ where: { userId, spaceId, status: 'active' }, select: { title: true }, take: 5 }),
    listActiveContext(userId, spaceId),
    db.project.findMany({ where: { userId, spaceId, status: 'active' }, select: { title: true, nextStep: true }, take: 5 }),
    computeDigest(userId, spaceId),
    db.note.count({ where: { userId, spaceId, kind: 'reflection', archivedAt: null, createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
    db.note.findFirst({ where: { userId, spaceId, kind: 'reflection', archivedAt: null }, orderBy: { createdAt: 'desc' }, select: { bodyMd: true } }),
    db.concept.findMany({ where: { userId, spaceId, lastFeeling: 'hard', kind: { not: 'area' } }, orderBy: { lastEngagedAt: 'desc' }, take: 5 }),
    db.concept.findMany({ where: { userId, spaceId, kind: { not: 'area' }, engagementCount: { gt: 0 } }, orderBy: { lastEngagedAt: 'desc' }, take: 15 }),
  ]);

  // Concepts the model may refer to: the ones behind today's suggestions, what felt hard, and what was touched lately.
  const wantedIds = [...new Set([...selected.flatMap((c) => c.conceptIds), ...hard.map((c) => c.id), ...recent.map((c) => c.id)])].slice(0, MAX_CONCEPTS);
  const concepts = wantedIds.length ? await db.concept.findMany({ where: { userId, spaceId, id: { in: wantedIds } } }) : [];
  const ordered = wantedIds.map((id) => concepts.find((c) => c.id === id)!).filter(Boolean);

  const conceptRefs = new Map(ordered.map((c, i) => [`c${i + 1}`, { id: c.id, title: c.title }]));
  const suggestions = selected.slice(0, MAX_SUGGESTIONS).map((c, i) => ({ alias: `s${i + 1}`, title: c.title, type: c.type, minutes: c.estimatedMinutes, reason: c.reason }));

  const snapshot: CompanionSnapshot = {
    spaceName: space.name,
    domain: space.domainKey,
    suggestions,
    concepts: ordered.map((c, i) => ({
      alias: `c${i + 1}`,
      title: c.title,
      status: c.status,
      lastFeeling: c.lastFeeling,
      daysSinceEngaged: c.lastEngagedAt ? Math.round(daysBetween(new Date(), c.lastEngagedAt)) : null,
    })),
    goals: goals.map((g) => g.title),
    activeContext: context.map((c) => `${c.kind}: ${c.text}`),
    projects,
    weekHighlights: week.highlights,
    lastReflection: recentReflection?.bodyMd.slice(0, 600) ?? null,
    reflectedThisWeek: reflections > 0,
    minutesAvailable: minutes,
    hints: packForDomain(space.domainKey)?.promptHints,
  };

  return {
    snapshot,
    refs: { suggestions: new Map(suggestions.map((s) => [s.alias, s.title])), concepts: conceptRefs },
  };
}

export async function companionReply(userId: string, request: CompanionRequest, signal?: AbortSignal): Promise<CompanionResult> {
  await assertSpaceOwned(userId, request.spaceId);
  const { snapshot, refs } = await buildSnapshot(userId, request.spaceId);

  const outcome = await runTaskManual(userId, companionTask, { message: request.message, history: request.history, snapshot }, request.manual, signal);
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };

  return {
    reply: outcome.object.reply,
    actions: resolveActions(outcome.object.actions, refs),
    provider: outcome.provider,
    model: outcome.model,
  };
}

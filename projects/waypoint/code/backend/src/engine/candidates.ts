import type { Concept } from '@prisma/client';
import { daysBetween } from '../lib/dates';
import type { EngineState } from './state';
import { isImbalanced, learnedEstimate, summarizeBalance } from './balance';
import { applyFeedbackTerms, relations } from './feedback';
import { effectiveStatus } from './status';
import type { RawCandidate } from './types';

const DORMANT_AREA_DAYS = 30;
const BRIDGE_MIN_CONNECTIONS = 2;

/** Types that take something in, as opposed to doing it: dropped for topics the person said they already know. */
const THINKING_IN: ReadonlySet<string> = new Set(['learn', 'explore']);

const DEFAULT_MINUTES = {
  continue: 15,
  frontier: 15,
  review: 10,
  apply: 20,
  projectStep: 20,
  bridge: 10,
  dormant: 10,
} as const;

/** IMPLEMENTATION_PLAN.md §14.4's spaced-revisit formula. */
function reviewIntervalDays(concept: Concept): number {
  let base = concept.engagementCount < 3 ? 3 : 7;
  if (concept.status === 'comfortable') base = 21;
  let interval = base * 1.6 ** Math.min(concept.engagementCount, 5);
  if (concept.lastFeeling === 'hard') interval *= 0.5;
  return interval;
}

function daysSinceEngaged(concept: Concept): number | null {
  if (!concept.lastEngagedAt) return null;
  return daysBetween(new Date(), concept.lastEngagedAt);
}

function isReviewDue(concept: Concept): boolean {
  const days = daysSinceEngaged(concept);
  return days !== null && days > reviewIntervalDays(concept);
}

function hasSatisfiedPrerequisites(concept: Concept, state: EngineState): boolean {
  const prerequisiteIds = state.links
    .filter((link) => link.type === 'builds_on' && link.fromConceptId === concept.id)
    .map((link) => link.toConceptId);
  if (prerequisiteIds.length === 0) return true;

  const byId = new Map(state.concepts.map((c) => [c.id, c]));
  return prerequisiteIds.every((id) => {
    const prereq = byId.get(id);
    return prereq?.status === 'practicing' || prereq?.status === 'comfortable';
  });
}

/** Areas are organizational containers, not learnable units -- they only ever surface via dormantAreaCandidates. */
function isLearnable(concept: Concept): boolean {
  return concept.kind !== 'area';
}

function conceptsUsedByActiveProjects(state: EngineState): Set<string> {
  const ids = new Set<string>();
  for (const project of state.activeProjects) {
    for (const pc of project.projectConcepts) ids.add(pc.conceptId);
  }
  return ids;
}

function continueCandidates(state: EngineState): RawCandidate[] {
  return state.concepts
    .filter((c) => {
      const status = effectiveStatus(c);
      return isLearnable(c) && (status === 'exploring' || status === 'practicing') && (state.recentSessionCounts.get(c.id) ?? 0) > 0;
    })
    .map((c) => {
      const sessions = state.recentSessionCounts.get(c.id) ?? 0;
      const exploring = effectiveStatus(c) === 'exploring';
      return {
        key: `continue:${c.id}`,
        type: exploring ? ('learn' as const) : ('practice' as const),
        tier: 'useful' as const,
        conceptIds: [c.id],
        title: exploring ? `Understand ${c.title}` : `Practice ${c.title}`,
        reason:
          sessions === 1
            ? `You started this recently.`
            : `You've worked on this ${sessions} times in the last two weeks.`,
        estimatedMinutes: DEFAULT_MINUTES.continue,
        terms: { momentum: Math.min(sessions / 3, 1) },
      };
    });
}

function frontierCandidates(state: EngineState): RawCandidate[] {
  return state.concepts
    .filter((c) => isLearnable(c) && effectiveStatus(c) === 'new' && hasSatisfiedPrerequisites(c, state))
    .map((c) => ({
      key: `frontier:${c.id}`,
      type: 'learn' as const,
      tier: 'useful' as const,
      conceptIds: [c.id],
      title: `Learn ${c.title}`,
      reason: `You haven't started this yet, and what it needs is already in place.`,
      estimatedMinutes: DEFAULT_MINUTES.frontier,
      terms: { novelty: 1 },
    }));
}

function reviewCandidates(state: EngineState): RawCandidate[] {
  return state.concepts
    .filter((c) => isLearnable(c) && isReviewDue(c))
    .map((c) => {
      const days = Math.round(daysSinceEngaged(c) ?? 0);
      return {
        key: `review:${c.id}`,
        type: 'review' as const,
        tier: 'useful' as const,
        conceptIds: [c.id],
        title: `Revisit ${c.title}`,
        reason: `You last worked on this ${days} day${days === 1 ? '' : 's'} ago.`,
        estimatedMinutes: DEFAULT_MINUTES.review,
        terms: { review: Math.min(days / (reviewIntervalDays(c) * 2), 1), struggle: c.lastFeeling === 'hard' ? 1 : 0 },
      };
    });
}

function applyCandidates(state: EngineState, appliedConceptIds: Set<string>): RawCandidate[] {
  return state.concepts
    .filter((c) => isLearnable(c) && c.status === 'comfortable' && !appliedConceptIds.has(c.id))
    .map((c) => ({
      key: `apply:${c.id}`,
      type: 'apply' as const,
      tier: 'useful' as const,
      conceptIds: [c.id],
      title: `Create something with ${c.title}`,
      reason: `You're comfortable with this, but haven't used it in anything yet.`,
      estimatedMinutes: DEFAULT_MINUTES.apply,
      terms: { applied: 1 },
    }));
}

function bridgeCandidates(state: EngineState): RawCandidate[] {
  const engagedRecently = new Set(state.recentSessionCounts.keys());
  const candidates: RawCandidate[] = [];

  for (const concept of state.concepts) {
    if (!isLearnable(concept)) continue;
    if (concept.engagementCount > 0) continue; // Frontier/Continue territory instead

    const neighbourTitles = state.links
      .filter((link) => link.fromConceptId === concept.id || link.toConceptId === concept.id)
      .map((link) => (link.fromConceptId === concept.id ? link.toConceptId : link.fromConceptId))
      .filter((id) => engagedRecently.has(id));

    if (neighbourTitles.length < BRIDGE_MIN_CONNECTIONS) continue;

    const names = neighbourTitles
      .map((id) => state.concepts.find((c) => c.id === id)?.title)
      .filter((title): title is string => Boolean(title));

    candidates.push({
      key: `bridge:${concept.id}`,
      type: 'explore' as const,
      tier: 'interesting' as const,
      conceptIds: [concept.id],
      title: `Explore ${concept.title}`,
      reason: `You haven't planned this, but it connects to ${names.slice(0, 3).join(', ')}, which you're working on.`,
      estimatedMinutes: DEFAULT_MINUTES.bridge,
      terms: { bridge: Math.min(neighbourTitles.length / 3, 1) },
    });
  }

  return candidates;
}

function dormantAreaCandidates(state: EngineState): RawCandidate[] {
  const areas = state.concepts.filter((c) => c.kind === 'area');
  const candidates: RawCandidate[] = [];

  for (const area of areas) {
    const children = state.concepts.filter((c) => state.parentArea.get(c.id) === area.id);
    const mostRecent = [area, ...children]
      .map((c) => c.lastEngagedAt)
      .filter((d): d is Date => d !== null)
      .sort((a, b) => b.getTime() - a.getTime())[0];

    const daysSince = mostRecent ? daysBetween(new Date(), mostRecent) : Infinity;
    if (daysSince < DORMANT_AREA_DAYS) continue;
    if (children.length === 0) continue;

    candidates.push({
      key: `dormant:${area.id}`,
      type: 'explore' as const,
      tier: 'interesting' as const,
      conceptIds: [area.id],
      title: `Look back at ${area.title}`,
      reason: mostRecent
        ? `You haven't touched this area in over a month.`
        : `You added this area but haven't explored it yet.`,
      estimatedMinutes: DEFAULT_MINUTES.dormant,
      terms: { dormant: 1 },
    });
  }

  return candidates;
}

/** One candidate per active project with a next step -- always required, always actionable. */
function projectStepCandidates(state: EngineState): RawCandidate[] {
  return state.activeProjects
    .filter((p) => p.nextStep && p.nextStep.trim().length > 0)
    .map((p) => ({
      key: `project-step:${p.id}`,
      type: 'create' as const,
      tier: 'required' as const,
      conceptIds: [],
      projectId: p.id,
      title: p.nextStep!,
      reason: `It's the next step in ${p.title}.`,
      estimatedMinutes: DEFAULT_MINUTES.projectStep,
      terms: { project: 1 },
    }));
}

/**
 * Concepts an active project depends on (role=learning_for) get boosted to
 * "required" and get the project's relevance folded into their score,
 * rather than generating a second, duplicate candidate for the same concept.
 */
function boostProjectLinkedCandidates(candidates: RawCandidate[], state: EngineState): void {
  const requiringProjectTitle = new Map<string, string>();
  for (const project of state.activeProjects) {
    for (const pc of project.projectConcepts) {
      if (pc.role === 'learning_for') requiringProjectTitle.set(pc.conceptId, project.title);
    }
  }

  for (const candidate of candidates) {
    const projectTitle = candidate.conceptIds.map((id) => requiringProjectTitle.get(id)).find(Boolean);
    if (projectTitle) {
      candidate.tier = 'required';
      candidate.terms.project = 1;
      candidate.reason = `${candidate.reason} It's also needed for ${projectTitle}.`;
    }
  }
}

/**
 * Candidates that serve an active goal, or that have something saved to
 * learn from, get a boost -- this is how Goals and Resources reach the
 * ranking instead of sitting in their own corner of the app.
 */
function applyGoalAndResourceTerms(candidates: RawCandidate[], state: EngineState): void {
  for (const candidate of candidates) {
    const goalTitle =
      candidate.conceptIds.map((id) => state.goalByConcept.get(id)).find(Boolean) ??
      (candidate.projectId ? state.goalByProject.get(candidate.projectId) : undefined);
    if (goalTitle) {
      candidate.terms.goal = 1;
      candidate.reason = `${candidate.reason} It supports your goal: ${goalTitle}.`;
    }

    if (candidate.conceptIds.some((id) => (state.openResourceCounts.get(id) ?? 0) > 0)) {
      candidate.terms.resource = 1;
      candidate.reason = `${candidate.reason} You've saved something to learn it from.`;
    }
  }
}

/**
 * What the user said matters right now. "Avoid" is a hard filter, applied
 * before anything is scored; the others are boosts that show up as terms in
 * the inspector, with the user's own words in the reason.
 */
function applyContext(candidates: RawCandidate[], state: EngineState): RawCandidate[] {
  const fx = state.context;
  const kept = candidates.filter(
    (c) =>
      !fx.avoidTypes.has(c.type) &&
      !(c.projectId && fx.avoidProjects.has(c.projectId)) &&
      !c.conceptIds.some((id) => fx.avoidConcepts.has(id)),
  );

  for (const candidate of kept) {
    const wording = (concepts: Map<string, string>, projects: Map<string, string>) =>
      candidate.conceptIds.map((id) => concepts.get(id)).find(Boolean) ?? (candidate.projectId ? projects.get(candidate.projectId) : undefined);

    const priority = wording(fx.priorityConcepts, fx.priorityProjects);
    if (priority) {
      candidate.terms.priority = 1;
      candidate.reason = `${candidate.reason} It's a priority for you: "${priority}".`;
    }
    const focus = wording(fx.focusConcepts, fx.focusProjects);
    if (focus) {
      candidate.terms.focus = 1;
      candidate.reason = `${candidate.reason} You're focusing on "${focus}".`;
    }
    // Curiosity only widens the "interesting" picks; it never outranks required work on its own.
    const curious = candidate.tier === 'interesting' ? wording(fx.curiousConcepts, new Map()) : undefined;
    if (curious) {
      candidate.terms.curious = 1;
      candidate.reason = `${candidate.reason} You said you were curious about "${curious}".`;
    }
  }
  return kept;
}

function applyFatigueAndRepetition(candidates: RawCandidate[], state: EngineState): void {
  for (const candidate of candidates) {
    const fatigue = candidate.conceptIds.reduce((sum, id) => sum + (state.recentFatigue.get(id) ?? 0), 0);
    if (fatigue > 0) candidate.terms.fatigue = fatigue;
    if (state.recentlyShownKeys.has(candidate.key)) candidate.terms.repetition = 1;
  }
}

/**
 * When someone has been mostly taking in and (almost) never making, offer
 * one small creation built from what they've been studying. Not a rule they
 * must follow: it is a normal candidate that competes on score, and under
 * "create" or "for you" its `applied` term lets it win.
 */
function balanceCandidates(state: EngineState): RawCandidate[] {
  if (!isImbalanced(summarizeBalance(state.recentMinutesByKind))) return [];

  const recent = state.concepts
    .filter((c) => isLearnable(c) && (state.recentSessionCounts.get(c.id) ?? 0) > 0)
    .sort((a, b) => (b.lastEngagedAt?.getTime() ?? 0) - (a.lastEngagedAt?.getTime() ?? 0))
    .slice(0, 3);
  if (recent.length === 0) return [];

  const { consumeMinutes, produceMinutes } = summarizeBalance(state.recentMinutesByKind);
  const names = recent.map((c) => c.title).join(', ');
  return [
    {
      key: 'balance:make-something',
      type: 'create' as const,
      tier: 'useful' as const,
      conceptIds: recent.map((c) => c.id),
      title: `Make something small with ${names}`,
      reason:
        produceMinutes === 0
          ? `You've spent ${consumeMinutes} minutes learning in the last two weeks and haven't made anything yet.`
          : `You've spent ${consumeMinutes} minutes learning but only ${produceMinutes} making in the last two weeks.`,
      estimatedMinutes: DEFAULT_MINUTES.apply,
      terms: { applied: 1.5 },
    },
  ];
}

/** Swaps hard-coded durations for the user's own average once there's enough history. */
function applyLearnedEstimates(candidates: RawCandidate[], state: EngineState): void {
  for (const candidate of candidates) {
    candidate.estimatedMinutes = learnedEstimate(state.kindStats.get(candidate.type), candidate.estimatedMinutes);
  }
}

export function generateCandidates(state: EngineState): RawCandidate[] {
  const appliedConceptIds = conceptsUsedByActiveProjects(state);

  const generated = [
    ...continueCandidates(state),
    ...frontierCandidates(state),
    ...reviewCandidates(state),
    ...applyCandidates(state, appliedConceptIds),
    ...bridgeCandidates(state),
    ...dormantAreaCandidates(state),
    ...projectStepCandidates(state),
    ...balanceCandidates(state),
  ]
    .filter((c) => !c.conceptIds.some((id) => state.blockedConceptIds.has(id)))
    // "I already know this": taking it in again (learning, exploring) is not suggested for a while.
    .filter((c) => !(THINKING_IN.has(c.type) && c.conceptIds.some((id) => state.alreadyKnownIds.has(id))));

  const candidates = applyContext(generated, state);

  boostProjectLinkedCandidates(candidates, state);
  applyLearnedEstimates(candidates, state);
  applyGoalAndResourceTerms(candidates, state);
  applyFatigueAndRepetition(candidates, state);
  applyFeedbackTerms(candidates, {
    profile: state.profile,
    events: state.feedbackEvents,
    skipsByType: state.skipsByType,
    kindCounts: state.kindCounts,
    ...relations(state.links),
  });

  return candidates;
}

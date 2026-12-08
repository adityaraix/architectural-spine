import type { ConceptStatus, Feeling } from '@prisma/client';

/**
 * Status labels are optional, user-owned and never a measurement (plan
 * §14.3). These helpers never change one on their own -- they only propose a
 * move, which the user accepts or dismisses.
 */

export interface HistoryEntry {
  occurredAt: Date;
  feeling: Feeling | null;
  kind: string;
  minutes: number;
}

export interface StatusSubject {
  id: string;
  title: string;
  kind: string;
  status: ConceptStatus | null;
  engagementCount: number;
  metadata: unknown;
}

export interface StatusSuggestion {
  conceptId: string;
  title: string;
  from: ConceptStatus | null;
  to: ConceptStatus;
  reason: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DISMISS_QUIET_DAYS = 30;
const MAX_SUGGESTIONS = 3;

/**
 * A concept with sessions but no (or a stale "new") label is treated as
 * exploring, so the engine stops telling someone they "haven't started" a
 * thing they've already worked on.
 */
export function effectiveStatus(concept: Pick<StatusSubject, 'status' | 'engagementCount'>): ConceptStatus {
  if (concept.status && concept.status !== 'new') return concept.status;
  return concept.engagementCount > 0 ? 'exploring' : 'new';
}

function dismissal(metadata: unknown): { dismissedAt: Date; atEngagement: number } | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const nudge = (metadata as { statusNudge?: { dismissedAt?: string; atEngagement?: number } }).statusNudge;
  if (!nudge?.dismissedAt) return null;
  return { dismissedAt: new Date(nudge.dismissedAt), atEngagement: nudge.atEngagement ?? 0 };
}

/** Most recent sessions first. */
function newestFirst(history: HistoryEntry[]): HistoryEntry[] {
  return [...history].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
}

function propose(concept: StatusSubject, history: HistoryEntry[]): StatusSuggestion | null {
  const sessions = newestFirst(history);
  if (sessions.length === 0) return null;
  // Decide from the stored label, not effectiveStatus: the point of the
  // first nudge is to turn an implicit "exploring" into a real label.
  const current: ConceptStatus = concept.status ?? 'new';
  const make = (to: ConceptStatus, reason: string): StatusSuggestion => ({
    conceptId: concept.id,
    title: concept.title,
    from: concept.status,
    to,
    reason,
  });

  if (current === 'new') {
    return make('exploring', `You've logged ${sessions.length === 1 ? 'a session' : `${sessions.length} sessions`} on this.`);
  }

  if (current === 'exploring') {
    const practiced = sessions.filter((s) => s.kind === 'practice').length;
    if (practiced >= 2 || sessions.length >= 3) {
      return make('practicing', `You've come back to this ${sessions.length} times. It looks like practice now.`);
    }
    return null;
  }

  if (current === 'practicing') {
    const lastThree = sessions.slice(0, 3);
    const spanDays = (lastThree[0].occurredAt.getTime() - lastThree[lastThree.length - 1].occurredAt.getTime()) / DAY_MS;
    const noneHard = lastThree.every((s) => s.feeling !== 'hard');
    const easy = lastThree.filter((s) => s.feeling === 'easy').length;
    if (lastThree.length === 3 && noneHard && easy >= 2 && spanDays >= 5) {
      return make('comfortable', `Your last 3 sessions over ${Math.round(spanDays)} days felt easy.`);
    }
    return null;
  }

  // comfortable: only ever suggest stepping back, and only on a recent hard session.
  const latest = sessions[0];
  if (latest.feeling === 'hard' && (Date.now() - latest.occurredAt.getTime()) / DAY_MS <= DISMISS_QUIET_DAYS) {
    return make('practicing', 'Your latest session felt hard. Worth moving this back to practicing?');
  }
  return null;
}

export function suggestStatusTransitions(
  concepts: StatusSubject[],
  historyByConcept: Map<string, HistoryEntry[]>,
  now: Date = new Date(),
): StatusSuggestion[] {
  const out: StatusSuggestion[] = [];

  for (const concept of concepts) {
    if (concept.kind === 'area') continue;

    const dismissed = dismissal(concept.metadata);
    if (dismissed) {
      const quiet = (now.getTime() - dismissed.dismissedAt.getTime()) / DAY_MS < DISMISS_QUIET_DAYS;
      // A dismissal holds until the quiet period passes OR new work happens.
      if (quiet && concept.engagementCount <= dismissed.atEngagement) continue;
    }

    const suggestion = propose(concept, historyByConcept.get(concept.id) ?? []);
    if (suggestion) out.push(suggestion);
  }

  // Quiet "you've started this" nudges last; real progress first.
  const rank = (s: StatusSuggestion) => (s.from === 'practicing' || s.to === 'comfortable' ? 0 : s.to === 'exploring' ? 2 : 1);
  return out.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_SUGGESTIONS);
}

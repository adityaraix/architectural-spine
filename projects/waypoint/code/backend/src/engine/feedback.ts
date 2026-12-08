import type { ActivityType, FeedbackReason } from '@prisma/client';
import type { LearnerProfile } from '../modules/spaces/profile';
import type { RawCandidate, TermKey } from './types';

/**
 * The engine's reading of what the person has told it and shown it, as four small, explainable terms.
 * Every one is conservative on purpose: it needs real evidence (not one stray tap), it expires, it only
 * ever nudges a score, and each shows up by name in the "why these suggestions" view. Nothing here asks an
 * AI anything.
 *
 *   preference  how they like to learn (their stated style, and types they keep skipping)
 *   relevance   "not relevant to my goal": pushes that topic, and what sits directly on it, down
 *   difficulty  "too hard / too easy / I already know this": steers toward the prerequisite or the next step
 *   gap         learned but never practised, practised but never applied
 */

export const PREFERENCE_SKIPS_NEEDED = 3;
export const RELEVANCE_DAYS = 30;
export const DIFFICULTY_DAYS = 21;
export const SKIP_LOOKBACK_DAYS = 21;
export const KNOWN_DAYS = 60;

export interface FeedbackEvent {
  conceptIds: string[];
  reason: FeedbackReason;
  type: ActivityType;
  at: Date;
}

/** Everything the four terms read. Kept small and plain so it is easy to test. */
export interface FeedbackInputs {
  profile?: LearnerProfile;
  /** Feedback given in the last 60 days. */
  events: FeedbackEvent[];
  /** Activities of each type skipped or dismissed in the last 21 days. */
  skipsByType: Map<string, number>;
  /** conceptId -> number of sessions of each kind in the last 90 days. */
  kindCounts: Map<string, Record<string, number>>;
  /** conceptId -> topics it builds on (its prerequisites). */
  prerequisitesOf: Map<string, Set<string>>;
  /** conceptId -> topics that build on it. */
  dependentsOf: Map<string, Set<string>>;
  now?: Date;
}

const DOING: ReadonlySet<ActivityType> = new Set(['practice', 'create', 'apply', 'experiment']);
const THINKING: ReadonlySet<ActivityType> = new Set(['learn', 'analyze']);
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const within = (e: FeedbackEvent, days: number, now: Date) => now.getTime() - e.at.getTime() <= days * 86_400_000;

/** Builds the lookups the terms need from the raw links. */
export function relations(links: Array<{ type: string; fromConceptId: string; toConceptId: string }>): { prerequisitesOf: Map<string, Set<string>>; dependentsOf: Map<string, Set<string>> } {
  const prerequisitesOf = new Map<string, Set<string>>();
  const dependentsOf = new Map<string, Set<string>>();
  for (const l of links) {
    if (l.type !== 'builds_on') continue;
    (prerequisitesOf.get(l.fromConceptId) ?? prerequisitesOf.set(l.fromConceptId, new Set()).get(l.fromConceptId)!).add(l.toConceptId);
    (dependentsOf.get(l.toConceptId) ?? dependentsOf.set(l.toConceptId, new Set()).get(l.toConceptId)!).add(l.fromConceptId);
  }
  return { prerequisitesOf, dependentsOf };
}

/** Topics the person said they already know: learning and exploring them is not suggested for a while. */
export function alreadyKnown(events: FeedbackEvent[], now: Date = new Date()): Set<string> {
  const out = new Set<string>();
  for (const e of events) if (e.reason === 'already_know' && within(e, KNOWN_DAYS, now)) for (const id of e.conceptIds) out.add(id);
  return out;
}

export function preference(candidate: RawCandidate, input: FeedbackInputs): number {
  let value = 0;
  const style = input.profile?.style;
  if ((style === 'practical' || style === 'project') && DOING.has(candidate.type)) value += 0.5;
  if (style === 'theory' && THINKING.has(candidate.type)) value += 0.5;
  // Only after several skips of the same kind of thing, and growing slowly: one tap is not a preference.
  const skips = input.skipsByType.get(candidate.type) ?? 0;
  if (skips >= PREFERENCE_SKIPS_NEEDED) value -= Math.min((skips - PREFERENCE_SKIPS_NEEDED + 1) * 0.25, 1);
  return clamp(value);
}

export function relevance(candidate: RawCandidate, input: FeedbackInputs): number {
  const now = input.now ?? new Date();
  let value = 0;
  for (const e of input.events) {
    if (e.reason !== 'not_relevant' || !within(e, RELEVANCE_DAYS, now)) continue;
    for (const x of e.conceptIds) {
      for (const id of candidate.conceptIds) {
        if (id === x) value = Math.min(value, -1);
        else if (input.prerequisitesOf.get(id)?.has(x)) value = Math.min(value, -0.5); // sits directly on the topic they said is not relevant
      }
    }
  }
  return value;
}

export function difficulty(candidate: RawCandidate, input: FeedbackInputs): number {
  const now = input.now ?? new Date();
  let value = 0;
  for (const e of input.events) {
    if (!within(e, e.reason === 'already_know' ? KNOWN_DAYS : DIFFICULTY_DAYS, now)) continue;
    for (const x of e.conceptIds) {
      for (const id of candidate.conceptIds) {
        const isTopic = id === x;
        const needsIt = input.prerequisitesOf.get(id)?.has(x); // candidate topic builds on x
        const isPrerequisiteOfIt = input.prerequisitesOf.get(x)?.has(id); // x builds on candidate topic
        if (e.reason === 'too_hard') {
          if (isTopic) value -= 1; // rest it for now
          if (isPrerequisiteOfIt) value += 1; // and offer what it needs
        } else if (e.reason === 'too_easy') {
          if (isTopic && THINKING.has(candidate.type)) value -= 1;
          if (needsIt) value += 0.5; // the next step up
        } else if (e.reason === 'already_know') {
          if (needsIt) value += 0.5;
        }
      }
    }
  }
  return clamp(value);
}

export function gap(candidate: RawCandidate, input: FeedbackInputs): { value: number; reason?: string } {
  let best = { value: 0, reason: undefined as string | undefined };
  for (const id of candidate.conceptIds) {
    const counts = input.kindCounts.get(id);
    if (!counts) continue;
    if (candidate.type === 'practice' && (counts.learn ?? 0) >= 1 && (counts.practice ?? 0) === 0) {
      best = { value: 1, reason: 'You learned this but have not practised it yet.' };
    }
    if (candidate.type === 'apply' && (counts.practice ?? 0) >= 2 && (counts.apply ?? 0) === 0 && (counts.create ?? 0) === 0) {
      best = { value: 1, reason: `You have practised this ${counts.practice} times but have not applied it yet.` };
    }
  }
  return best;
}

/** Adds the four terms to each candidate (only where they are not zero), and explains a gap in plain words. */
export function applyFeedbackTerms(candidates: RawCandidate[], input: FeedbackInputs): void {
  for (const c of candidates) {
    const set = (term: TermKey, value: number) => {
      if (value !== 0) c.terms[term] = value;
    };
    set('preference', preference(c, input));
    set('relevance', relevance(c, input));
    set('difficulty', difficulty(c, input));
    const g = gap(c, input);
    set('gap', g.value);
    if (g.reason) c.reason = g.reason;
  }
}

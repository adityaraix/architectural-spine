import type { ActivityType, Intent } from '@prisma/client';
import type { ScoredCandidate } from './types';

const MAX_SELECTED = 4;
const TIME_TOLERANCE_MINUTES = 5;

/** Which activity types an explicit intent favours (plan §16.2). `for_you` has no restriction. */
const INTENT_TYPES: Partial<Record<Intent, ActivityType[]>> = {
  learn: ['learn'],
  practice: ['practice'],
  explore: ['explore', 'analyze'],
  create: ['create', 'apply', 'experiment'],
  review: ['review'],
};

/**
 * Picks up to 4 candidates (1 primary + up to 3 alternates): candidates that
 * fit the time budget, preferring the intent's favoured types, with no two
 * of the same type, and (for "for_you") a guaranteed Interesting pick so the
 * engine doesn't turn into a rigid curriculum. Mutates every candidate with
 * `selected`/`rank`/`rejectedBecause` so the full ranking is preserved for
 * storage, even though only the selected ones become activities.
 */
export function selectCandidates(scored: ScoredCandidate[], intent: Intent, minutes: number): ScoredCandidate[] {
  const preferredTypes = INTENT_TYPES[intent] ?? [];
  const maxMinutes = minutes + TIME_TOLERANCE_MINUTES;

  const withinTime = scored.filter((c) => c.estimatedMinutes <= maxMinutes);
  const pool =
    preferredTypes.length > 0
      ? [...withinTime.filter((c) => preferredTypes.includes(c.type)), ...withinTime.filter((c) => !preferredTypes.includes(c.type))]
      : withinTime;

  const selected: ScoredCandidate[] = [];
  const usedTypes = new Set<ActivityType>();

  for (const candidate of pool) {
    if (selected.length >= MAX_SELECTED) break;
    if (usedTypes.has(candidate.type)) continue;
    selected.push(candidate);
    usedTypes.add(candidate.type);
  }

  // Exploration budget: "for_you" always tries to surface one Interesting
  // pick, even if it would otherwise be crowded out by higher-scoring
  // Required/Useful ones -- see IMPLEMENTATION_PLAN.md §16.6.
  if (intent === 'for_you' && selected.length > 1 && !selected.some((c) => c.tier === 'interesting')) {
    const interesting = pool.find((c) => c.tier === 'interesting' && !selected.includes(c));
    if (interesting) selected[selected.length - 1] = interesting;
  }

  for (const candidate of scored) {
    if (selected.includes(candidate)) {
      candidate.selected = true;
      candidate.rank = selected.indexOf(candidate) + 1;
    } else if (candidate.estimatedMinutes > maxMinutes) {
      candidate.rejectedBecause = 'too_long';
    } else {
      candidate.rejectedBecause = 'lower_score';
    }
  }

  return selected;
}

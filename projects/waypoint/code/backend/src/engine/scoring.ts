import type { Intent } from '@prisma/client';
import { INTENT_PROFILES, jitter } from './profiles';
import type { RawCandidate, ScoredCandidate } from './types';

// Fixed penalties, applied regardless of intent -- being recently skipped or
// re-shown should always count against a candidate, not just when the
// current intent happens to weight it.
const FATIGUE_WEIGHT = 1.5;
const REPETITION_WEIGHT = 0.8;

export interface ScoreContribution {
  term: string;
  value: number;
  weight: number;
  contribution: number;
}

/**
 * Every term's share of the score, including the fixed penalties and the
 * date-seeded jitter. `scoreCandidate` is just the sum of these, so the
 * engine inspector can never disagree with the real ranking.
 */
export function explainScore(candidate: RawCandidate, intent: Intent, localDate: string): ScoreContribution[] {
  const profile = INTENT_PROFILES[intent];
  const rows: ScoreContribution[] = [];

  for (const [term, value] of Object.entries(candidate.terms)) {
    if (value === undefined || value === 0) continue;
    if (term === 'fatigue') rows.push({ term, value, weight: -FATIGUE_WEIGHT, contribution: -value * FATIGUE_WEIGHT });
    else if (term === 'repetition') rows.push({ term, value, weight: -REPETITION_WEIGHT, contribution: -value * REPETITION_WEIGHT });
    else {
      const weight = profile[term as keyof typeof profile] ?? 0;
      rows.push({ term, value, weight, contribution: weight * value });
    }
  }

  rows.push({ term: 'jitter', value: 1, weight: 1, contribution: jitter(`${localDate}:${candidate.key}`) });
  return rows;
}

export function scoreCandidate(candidate: RawCandidate, intent: Intent, localDate: string): number {
  return explainScore(candidate, intent, localDate).reduce((sum, row) => sum + row.contribution, 0);
}

export function scoreCandidates(candidates: RawCandidate[], intent: Intent, localDate: string): ScoredCandidate[] {
  return candidates
    .map((candidate) => ({ ...candidate, score: scoreCandidate(candidate, intent, localDate), selected: false }))
    .sort((a, b) => b.score - a.score);
}

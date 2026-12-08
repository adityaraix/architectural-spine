import type { ActivityTier, ActivityType } from '@prisma/client';

/**
 * A term the score is built from (IMPLEMENTATION_PLAN.md §16.5).
 */
export type TermKey =
  | 'project'
  | 'momentum'
  | 'review'
  | 'struggle'
  | 'novelty'
  | 'bridge'
  | 'dormant'
  | 'applied'
  | 'fatigue'
  | 'repetition'
  | 'goal'
  | 'resource'
  | 'focus'
  | 'priority'
  | 'curious'
  | 'preference'
  | 'relevance'
  | 'difficulty'
  | 'gap';

export interface RawCandidate {
  /** Stable across regenerations (e.g. `frontier:<conceptId>`), used for dedupe and fatigue/repetition lookups. */
  key: string;
  type: ActivityType;
  tier: ActivityTier;
  conceptIds: string[];
  projectId?: string;
  title: string;
  instructionsMd?: string;
  reason: string;
  estimatedMinutes: number;
  terms: Partial<Record<TermKey, number>>;
}

export interface ScoredCandidate extends RawCandidate {
  score: number;
  selected: boolean;
  rank?: number;
  rejectedBecause?: string;
}

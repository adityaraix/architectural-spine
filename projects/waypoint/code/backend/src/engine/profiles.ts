import type { Intent } from '@prisma/client';
import type { TermKey } from './types';

/**
 * Per-intent term weights (IMPLEMENTATION_PLAN.md §16.5). The user's chosen
 * intent changes what the engine optimizes for -- it never changes what
 * candidates exist, only how they're ranked.
 */
export const INTENT_PROFILES: Record<Intent, Partial<Record<TermKey, number>>> = {
  for_you: { project: 1.5, momentum: 1.5, review: 1.2, struggle: 1.0, novelty: 0.6, bridge: 0.6, applied: 0.8, goal: 1.2, resource: 0.5, focus: 2.0, priority: 2.5, curious: 0.8, preference: 1.0, relevance: 2.0, difficulty: 1.2, gap: 1.0 },
  learn: { project: 1.2, novelty: 1.8, bridge: 1.2, goal: 1.0, resource: 0.8, focus: 1.6, priority: 2.0, curious: 0.4, preference: 1.0, relevance: 2.0, difficulty: 1.2, gap: 0.3 },
  practice: { momentum: 2.0, review: 1.2, struggle: 1.4, goal: 0.4, resource: 0.3, focus: 1.6, priority: 2.0, curious: 0.2, preference: 1.0, relevance: 2.0, difficulty: 1.2, gap: 1.6 },
  explore: { novelty: 1.2, bridge: 1.8, dormant: 1.6, goal: 0.6, resource: 1.0, focus: 0.8, priority: 1.5, curious: 1.6, preference: 0.6, relevance: 1.5, difficulty: 0.8, gap: 0.2 },
  create: { project: 2.0, applied: 1.8, goal: 1.0, focus: 1.4, priority: 2.0, curious: 0.4, preference: 1.0, relevance: 2.0, difficulty: 1.0, gap: 1.2 },
  review: { review: 2.0, struggle: 1.4, momentum: 0.4, focus: 0.6, priority: 1.0, preference: 0.6, relevance: 2.0, difficulty: 1.0, gap: 0.2 },
};

/** A small, date-seeded amount of jitter so ties don't always resolve the same way, but stay stable within a day. */
export function jitter(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 1000) / 100000; // 0 .. 0.01
}

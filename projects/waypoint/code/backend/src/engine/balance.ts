/**
 * Two small facts the engine learns from history rather than guessing:
 * how long a kind of session really takes for this person, and whether
 * they are taking in far more than they make.
 */

export interface KindStat {
  count: number;
  avgMinutes: number;
}

export const MIN_SAMPLES_FOR_ESTIMATE = 3;
const MIN_ESTIMATE = 5;
const MAX_ESTIMATE = 90;

/** Replaces a hard-coded default with the user's own average once there are enough sessions. */
export function learnedEstimate(stat: KindStat | undefined, fallback: number): number {
  if (!stat || stat.count < MIN_SAMPLES_FOR_ESTIMATE) return fallback;
  const rounded = Math.round(stat.avgMinutes / 5) * 5;
  return Math.min(MAX_ESTIMATE, Math.max(MIN_ESTIMATE, rounded));
}

const CONSUMING = new Set(['learn', 'review', 'analyze', 'explore']);
const PRODUCING = new Set(['create', 'experiment', 'apply']);

export interface Balance {
  consumeMinutes: number;
  produceMinutes: number;
}

export function summarizeBalance(minutesByKind: Map<string, number>): Balance {
  let consumeMinutes = 0;
  let produceMinutes = 0;
  for (const [kind, minutes] of minutesByKind) {
    if (CONSUMING.has(kind)) consumeMinutes += minutes;
    else if (PRODUCING.has(kind)) produceMinutes += minutes;
    // 'practice' is deliberately neutral: it's neither taking in nor making.
  }
  return { consumeMinutes, produceMinutes };
}

export const IMBALANCE_MIN_CONSUME_MINUTES = 90;
export const IMBALANCE_RATIO = 5;

/** True when someone has been mostly studying and (almost) never making. */
export function isImbalanced(balance: Balance): boolean {
  if (balance.consumeMinutes < IMBALANCE_MIN_CONSUME_MINUTES) return false;
  return balance.consumeMinutes >= balance.produceMinutes * IMBALANCE_RATIO;
}

import type { Feeling } from '@prisma/client';
import type { KindStat } from './balance';
import type { HistoryEntry } from './status';

export const MOMENTUM_LOOKBACK_DAYS = 14;
export const HISTORY_LOOKBACK_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionRow {
  kind: string;
  minutes: number;
  feeling: Feeling | null;
  occurredAt: Date;
  conceptIds: string[];
}

export interface SessionSignals {
  /** conceptId -> sessions touching it in the last 14 days. */
  recentSessionCounts: Map<string, number>;
  /** conceptId -> its sessions over the history window. */
  sessionHistory: Map<string, HistoryEntry[]>;
  /** session kind -> how many and how long, over the history window. */
  kindStats: Map<string, KindStat>;
  /** session kind -> minutes in the last 14 days. */
  recentMinutesByKind: Map<string, number>;
  /** conceptId -> sessions of each kind over the history window. */
  kindCounts: Map<string, Record<string, number>>;
}

/** One pass over the user's recent sessions, producing everything the engine learns from history. */
export function deriveSessionSignals(sessions: SessionRow[], now: Date = new Date()): SessionSignals {
  const recentCutoff = now.getTime() - MOMENTUM_LOOKBACK_DAYS * DAY_MS;
  const recentSessionCounts = new Map<string, number>();
  const sessionHistory = new Map<string, HistoryEntry[]>();
  const totals = new Map<string, { count: number; minutes: number }>();
  const recentMinutesByKind = new Map<string, number>();
  const kindCounts = new Map<string, Record<string, number>>();

  for (const session of sessions) {
    const isRecent = session.occurredAt.getTime() >= recentCutoff;

    const total = totals.get(session.kind) ?? { count: 0, minutes: 0 };
    total.count += 1;
    total.minutes += session.minutes;
    totals.set(session.kind, total);

    if (isRecent) recentMinutesByKind.set(session.kind, (recentMinutesByKind.get(session.kind) ?? 0) + session.minutes);

    for (const conceptId of session.conceptIds) {
      const counts = kindCounts.get(conceptId) ?? {};
      counts[session.kind] = (counts[session.kind] ?? 0) + 1;
      kindCounts.set(conceptId, counts);
      if (isRecent) recentSessionCounts.set(conceptId, (recentSessionCounts.get(conceptId) ?? 0) + 1);
      const list = sessionHistory.get(conceptId) ?? [];
      list.push({ occurredAt: session.occurredAt, feeling: session.feeling, kind: session.kind, minutes: session.minutes });
      sessionHistory.set(conceptId, list);
    }
  }

  const kindStats = new Map<string, KindStat>();
  for (const [kind, { count, minutes }] of totals) kindStats.set(kind, { count, avgMinutes: minutes / count });

  return { recentSessionCounts, sessionHistory, kindStats, recentMinutesByKind, kindCounts };
}

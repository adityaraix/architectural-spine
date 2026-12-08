import { isImbalanced, summarizeBalance } from './balance';
import { localDateString } from '../lib/dates';

/**
 * A plain-language summary of the last 7 days, computed only from logged
 * sessions and creations -- no AI. It describes what happened; it never
 * grades it (no scores, no streaks, no "you should").
 */

export interface DigestSession {
  occurredAt: Date;
  kind: string;
  minutes: number;
  feeling: 'easy' | 'ok' | 'hard' | null;
  conceptIds: string[];
}

export interface DigestInput {
  /** Sessions from the last 14 days (this week plus the one before it). */
  sessions: DigestSession[];
  /** Creations made in the last 7 days. */
  creationsThisWeek: number;
  conceptTitles: Map<string, string>;
  timezone: string;
  now?: Date;
}

export interface Digest {
  from: string;
  to: string;
  totals: { sessions: number; minutes: number; activeDays: number; creations: number };
  previous: { sessions: number; minutes: number; activeDays: number };
  byKind: Array<{ kind: string; minutes: number; sessions: number }>;
  topConcepts: Array<{ id: string; title: string; sessions: number; minutes: number }>;
  struggles: Array<{ id: string; title: string }>;
  highlights: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SIGNIFICANT_CHANGE = 0.2;

function summarize(sessions: DigestSession[], timezone: string) {
  const days = new Set(sessions.map((s) => localDateString(timezone, s.occurredAt)));
  return {
    sessions: sessions.length,
    minutes: sessions.reduce((sum, s) => sum + s.minutes, 0),
    activeDays: days.size,
  };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function buildDigest(input: DigestInput): Digest {
  const now = input.now ?? new Date();
  const weekStart = new Date(now.getTime() - 7 * DAY_MS);
  const previousStart = new Date(now.getTime() - 14 * DAY_MS);

  const thisWeek = input.sessions.filter((s) => s.occurredAt >= weekStart && s.occurredAt <= now);
  const lastWeek = input.sessions.filter((s) => s.occurredAt >= previousStart && s.occurredAt < weekStart);

  const current = summarize(thisWeek, input.timezone);
  const previous = summarize(lastWeek, input.timezone);

  const kinds = new Map<string, { minutes: number; sessions: number }>();
  const concepts = new Map<string, { sessions: number; minutes: number }>();
  const hard = new Set<string>();
  for (const session of thisWeek) {
    const k = kinds.get(session.kind) ?? { minutes: 0, sessions: 0 };
    k.minutes += session.minutes;
    k.sessions += 1;
    kinds.set(session.kind, k);

    for (const id of session.conceptIds) {
      const c = concepts.get(id) ?? { sessions: 0, minutes: 0 };
      c.sessions += 1;
      c.minutes += session.minutes;
      concepts.set(id, c);
      if (session.feeling === 'hard') hard.add(id);
    }
  }

  const titled = (id: string) => input.conceptTitles.get(id);
  const topConcepts = [...concepts]
    .filter(([id]) => titled(id))
    .sort((a, b) => b[1].sessions - a[1].sessions || b[1].minutes - a[1].minutes)
    .slice(0, 5)
    .map(([id, v]) => ({ id, title: titled(id)!, ...v }));
  const struggles = [...hard].filter((id) => titled(id)).map((id) => ({ id, title: titled(id)! }));
  const byKind = [...kinds].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => b.minutes - a.minutes);

  const highlights: string[] = [];
  if (current.sessions === 0) {
    highlights.push(
      input.creationsThisWeek > 0
        ? `No sessions logged this week, but you made ${plural(input.creationsThisWeek, 'thing')}.`
        : 'No sessions logged this week. Even ten minutes counts when you are ready.',
    );
  } else {
    highlights.push(
      `You logged ${plural(current.sessions, 'session')} (${current.minutes} minutes) across ${plural(current.activeDays, 'day')}.`,
    );

    if (previous.minutes > 0) {
      const change = (current.minutes - previous.minutes) / previous.minutes;
      if (Math.abs(change) >= SIGNIFICANT_CHANGE) {
        highlights.push(`That is ${Math.round(Math.abs(change) * 100)}% ${change > 0 ? 'more' : 'less'} time than the week before.`);
      }
    } else if (lastWeek.length === 0) {
      highlights.push('Nothing was logged the week before, so this is a fresh start.');
    }

    if (topConcepts[0] && topConcepts[0].sessions > 1) {
      highlights.push(`You came back to ${topConcepts[0].title} ${topConcepts[0].sessions} times.`);
    }

    const balance = summarizeBalance(new Map(byKind.map((k) => [k.kind, k.minutes])));
    if (isImbalanced(balance)) {
      highlights.push(
        `You spent ${balance.consumeMinutes} minutes taking things in and ${balance.produceMinutes === 0 ? 'none' : balance.produceMinutes} making.`,
      );
    } else if (balance.produceMinutes >= 30 && balance.produceMinutes > balance.consumeMinutes) {
      highlights.push('You spent more time making than studying this week.');
    }
  }

  if (input.creationsThisWeek > 0 && current.sessions > 0) {
    highlights.push(`You made ${plural(input.creationsThisWeek, 'thing')}.`);
  }
  if (struggles.length > 0) {
    highlights.push(`${struggles.map((s) => s.title).join(', ')} felt hard. Worth another look.`);
  }

  return {
    from: localDateString(input.timezone, weekStart),
    to: localDateString(input.timezone, now),
    totals: { ...current, creations: input.creationsThisWeek },
    previous,
    byKind,
    topConcepts,
    struggles,
    highlights,
  };
}

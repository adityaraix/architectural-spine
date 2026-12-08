import { localDate } from './streak';

export interface ActivityRow {
  occurredAt: string;
  minutes: number;
  kind: string;
}

export interface GridCell {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  minutes: number;
  sessions: number;
  /** 0 = nothing logged; 1-4 = a little to a lot. */
  level: 0 | 1 | 2 | 3 | 4;
  /** After today: drawn faintly, never counted. */
  future: boolean;
}

export interface ActivityGrid {
  /** Columns of seven days, Monday first, oldest column first. */
  weeks: GridCell[][];
  months: Array<{ column: number; label: string }>;
  totalMinutes: number;
  totalSessions: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
}

export function levelFor(minutes: number): GridCell['level'] {
  if (minutes <= 0) return 0;
  if (minutes < 15) return 1;
  if (minutes < 30) return 2;
  if (minutes < 60) return 3;
  return 4;
}

const day = (y: number, m: number, d: number) => new Date(y, m, d);

/** A GitHub-style grid of the last `weeks` weeks, built only from what was logged. Days are the person's local days. */
export function buildGrid(rows: ActivityRow[], now: Date = new Date(), weeks = 26): ActivityGrid {
  const perDay = new Map<string, { minutes: number; sessions: number }>();
  for (const r of rows) {
    const key = localDate(new Date(r.occurredAt));
    const cur = perDay.get(key) ?? { minutes: 0, sessions: 0 };
    cur.minutes += r.minutes;
    cur.sessions += 1;
    perDay.set(key, cur);
  }

  const today = day(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (today.getDay() + 6) % 7; // Monday = 0
  const start = day(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset - (weeks - 1) * 7);
  const todayKey = localDate(today);

  const columns: GridCell[][] = [];
  const months: ActivityGrid['months'] = [];
  let lastMonth = -1;
  for (let w = 0; w < weeks; w += 1) {
    const col: GridCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const date = day(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + d);
      const key = localDate(date);
      const hit = perDay.get(key);
      const future = key > todayKey;
      col.push({ date: key, minutes: future ? 0 : (hit?.minutes ?? 0), sessions: future ? 0 : (hit?.sessions ?? 0), level: future ? 0 : levelFor(hit?.minutes ?? 0), future });
    }
    const first = day(start.getFullYear(), start.getMonth(), start.getDate() + w * 7);
    if (first.getMonth() !== lastMonth) {
      months.push({ column: w, label: first.toLocaleDateString(undefined, { month: 'short' }) });
      lastMonth = first.getMonth();
    }
    columns.push(col);
  }

  const cells = columns.flat().filter((c) => !c.future);
  const active = cells.filter((c) => c.sessions > 0);

  let longest = 0;
  let run = 0;
  for (const c of cells) {
    run = c.sessions > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // Not having practised yet today does not break the streak; only a missed whole day does.
  let current = 0;
  let i = cells.length - 1;
  if (i >= 0 && cells[i].sessions === 0) i -= 1;
  while (i >= 0 && cells[i].sessions > 0) {
    current += 1;
    i -= 1;
  }

  return {
    weeks: columns,
    months,
    totalMinutes: active.reduce((n, c) => n + c.minutes, 0),
    totalSessions: active.reduce((n, c) => n + c.sessions, 0),
    activeDays: active.length,
    currentStreak: current,
    longestStreak: longest,
  };
}

export const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];

/** Where the streak is heading: the last milestone passed (if any) and the next one with how far along it is. */
export function nextMilestone(streak: number): { reached: number | null; next: number; progress: number } {
  const reached = [...MILESTONES].reverse().find((m) => streak >= m) ?? null;
  const next = MILESTONES.find((m) => m > streak) ?? streak + 100;
  const from = reached ?? 0;
  return { reached, next, progress: Math.min(1, (streak - from) / (next - from)) };
}

/** Minutes per kind of activity over the rows, biggest first. */
export function kindBreakdown(rows: ActivityRow[]): Array<{ kind: string; minutes: number; sessions: number }> {
  const by = new Map<string, { minutes: number; sessions: number }>();
  for (const r of rows) {
    const cur = by.get(r.kind) ?? { minutes: 0, sessions: 0 };
    cur.minutes += r.minutes;
    cur.sessions += 1;
    by.set(r.kind, cur);
  }
  return [...by.entries()].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => b.minutes - a.minutes);
}

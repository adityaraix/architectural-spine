export interface DayDot {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Single letter for the weekday. */
  letter: string;
  active: boolean;
  isToday: boolean;
}

export interface WeekActivity {
  days: DayDot[];
  /** Consecutive active days ending today, or ending yesterday if today has no session yet. */
  streak: number;
  minutesThisWeek: number;
  activeDays: number;
}

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** A local-time calendar date, so a session at 11pm counts for that evening, not the next UTC day. */
export function localDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function daysAgo(now: Date, n: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
}

/** The last seven days (oldest first, today last), a streak, and minutes: all from sessions the person logged. */
export function weekActivity(sessions: Array<{ occurredAt: string; minutes: number }>, now: Date = new Date()): WeekActivity {
  const byDay = new Map<string, number>();
  for (const s of sessions) {
    const key = localDate(new Date(s.occurredAt));
    byDay.set(key, (byDay.get(key) ?? 0) + s.minutes);
  }

  const days: DayDot[] = [];
  let minutesThisWeek = 0;
  for (let i = 6; i >= 0; i -= 1) {
    const d = daysAgo(now, i);
    const date = localDate(d);
    const minutes = byDay.get(date) ?? 0;
    minutesThisWeek += minutes;
    days.push({ date, letter: LETTERS[d.getDay()], active: byDay.has(date), isToday: i === 0 });
  }

  // Not having practised yet today does not break a streak; only a missed whole day does.
  let streak = 0;
  let start = byDay.has(localDate(now)) ? 0 : 1;
  while (byDay.has(localDate(daysAgo(now, start)))) {
    streak += 1;
    start += 1;
  }

  return { days, streak, minutesThisWeek, activeDays: days.filter((d) => d.active).length };
}

export function greeting(now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 5) return 'Still up?';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysAgo(n: number): Date {
  return new Date(Date.now() - n * DAY_MS);
}

export function daysBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / DAY_MS;
}

/** "YYYY-MM-DD" in the given IANA timezone -- used as the Today cache key. */
export function localDateString(timezone: string, date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

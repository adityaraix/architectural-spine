/**
 * A practice timer that stays accurate when the tab is in the background or
 * the laptop sleeps: it stores when it started rather than counting ticks, and
 * works out the elapsed time from the clock whenever asked.
 */
export interface TimerState {
  /** Milliseconds banked from earlier runs (before the last pause). */
  accumulatedMs: number;
  /** When the current run began, or null when paused or never started. */
  startedAt: number | null;
}

export const initialTimer: TimerState = { accumulatedMs: 0, startedAt: null };

export const isRunning = (t: TimerState) => t.startedAt !== null;

export const elapsedMs = (t: TimerState, now: number): number => t.accumulatedMs + (t.startedAt === null ? 0 : Math.max(0, now - t.startedAt));

export const start = (t: TimerState, now: number): TimerState => (t.startedAt === null ? { ...t, startedAt: now } : t);

export const pause = (t: TimerState, now: number): TimerState => (t.startedAt === null ? t : { accumulatedMs: elapsedMs(t, now), startedAt: null });

export const reset = (): TimerState => initialTimer;

/** 3725000 -> "1:02:05", 65000 -> "1:05". */
export function formatElapsed(ms: number): string {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/**
 * Minutes to log for a finished session: rounded to the nearest minute, but
 * never zero for real practice, and capped at what a session can hold (600).
 */
export function minutesToLog(ms: number): number {
  if (ms < 15_000) return 0; // a mis-tap, not a session
  return Math.min(600, Math.max(1, Math.round(ms / 60_000)));
}

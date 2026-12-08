/** Metronome timing, kept separate from the audio so the maths can be tested. */

export const MIN_BPM = 30;
export const MAX_BPM = 240;

export const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(Number.isFinite(bpm) ? bpm : 120)));

export interface Beat {
  /** When to sound it, in the audio clock's seconds. */
  time: number;
  /** 0-based position in the bar. */
  index: number;
  accent: boolean;
}

export interface BeatCursor {
  nextTime: number;
  nextIndex: number;
}

/**
 * All the beats that fall before `until`, and where to resume from. A
 * metronome built on setInterval drifts; this is driven by the audio clock
 * instead: a timer wakes up often, asks for every beat due in the next
 * stretch, and schedules them precisely. Changing tempo only changes the gap
 * after the beats already scheduled, so it never glitches.
 */
export function beatsBefore(cursor: BeatCursor, until: number, bpm: number, beatsPerBar: number): { beats: Beat[]; cursor: BeatCursor } {
  const gap = 60 / clampBpm(bpm);
  const beats: Beat[] = [];
  let { nextTime, nextIndex } = cursor;
  while (nextTime < until) {
    beats.push({ time: nextTime, index: nextIndex, accent: nextIndex === 0 });
    nextTime += gap;
    nextIndex = (nextIndex + 1) % Math.max(1, beatsPerBar);
  }
  return { beats, cursor: { nextTime, nextIndex } };
}

/**
 * Tap tempo: the tempo implied by a series of tap timestamps (ms). Uses the
 * most recent taps, ignores a long pause as "starting over", and needs at
 * least two taps.
 */
export function tapTempo(taps: number[], maxTaps = 6, resetAfterMs = 2000): number | null {
  const recent: number[] = [];
  for (let i = taps.length - 1; i >= 0 && recent.length < maxTaps; i -= 1) {
    if (recent.length > 0 && recent[0] - taps[i] > resetAfterMs) break;
    recent.unshift(taps[i]);
  }
  if (recent.length < 2) return null;
  const average = (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
  return average > 0 ? clampBpm(60_000 / average) : null;
}

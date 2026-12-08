import { useCallback, useEffect, useState } from 'react';

const KEY = 'learnstuff:motion';

export interface MotionEnv {
  reducedMotion: boolean;
  saveData: boolean;
  /** `navigator.connection.effectiveType`: 'slow-2g' | '2g' | '3g' | '4g'. Missing in some browsers. */
  effectiveType?: string;
  /** The person's own switch in Settings. */
  off: boolean;
}

/**
 * Whether the page-to-page travel animation should run. It is skipped, never degraded halfway, when the person
 * asked for less motion, turned it off, has data saver on, or is on a very slow connection: those are exactly
 * the cases where extra work is unwelcome. The page itself works identically either way.
 */
export function travelAllowed(env: MotionEnv): boolean {
  if (env.off || env.reducedMotion || env.saveData) return false;
  return env.effectiveType !== 'slow-2g' && env.effectiveType !== '2g';
}

interface NetworkInfo {
  saveData?: boolean;
  effectiveType?: string;
}

/** Reads the browser's hints. Safe to call anywhere on the client; on the server it reports "no motion". */
export function readMotionEnv(): MotionEnv {
  if (typeof window === 'undefined') return { reducedMotion: true, saveData: false, off: true };
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  let off = false;
  try {
    off = window.localStorage.getItem(KEY) === 'off';
  } catch {
    // Storage blocked: motion stays on.
  }
  return {
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    saveData: conn?.saveData === true,
    effectiveType: conn?.effectiveType,
    off,
  };
}

/** True when the connection is good enough to fetch the next topic ahead of time. */
export function canPrefetch(env: MotionEnv = readMotionEnv()): boolean {
  return !env.saveData && env.effectiveType !== 'slow-2g' && env.effectiveType !== '2g' && env.effectiveType !== '3g';
}

/** Per-browser switch for the travel animation (Settings). */
export function useMotionSetting() {
  const [on, setOnState] = useState(true);
  useEffect(() => {
    try {
      setOnState(window.localStorage.getItem(KEY) !== 'off');
    } catch {
      // Stays on.
    }
  }, []);
  const setOn = useCallback((value: boolean) => {
    setOnState(value);
    try {
      window.localStorage.setItem(KEY, value ? 'on' : 'off');
    } catch {
      // Applies for this page view only.
    }
  }, []);
  return { on, setOn };
}

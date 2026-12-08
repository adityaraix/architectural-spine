import { useCallback, useEffect, useState } from 'react';

const KEY = 'learnstuff:engine-details';

/** Per-browser preference: show the "why was this suggested?" panel on Today. */
export function useEngineDetails() {
  const [enabled, setEnabledState] = useState(false);

  useEffect(() => {
    try {
      setEnabledState(window.localStorage.getItem(KEY) === '1');
    } catch {
      // Storage can be blocked; the panel just stays off.
    }
  }, []);

  const setEnabled = useCallback((value: boolean) => {
    setEnabledState(value);
    try {
      window.localStorage.setItem(KEY, value ? '1' : '0');
    } catch {
      // Not persisted, still applies for this page view.
    }
  }, []);

  return { enabled, setEnabled };
}

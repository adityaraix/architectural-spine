'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * A sliding underline for a row of tabs: it glides to the active tab instead of jumping. Put `container` on the
 * (relatively positioned) row, `register(key)` as the ref of each tab, and draw the bar with `box`.
 */
export function useIndicator(activeKey: string | undefined) {
  const container = useRef<HTMLElement | null>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [box, setBox] = useState<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const el = activeKey ? items.current.get(activeKey) : undefined;
    if (!el) return setBox(null);
    setBox({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeKey]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    // Tab widths change once the fonts have loaded.
    void document.fonts?.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const register = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) items.current.set(key, el);
      else items.current.delete(key);
    },
    [],
  );

  return { container, register, box };
}

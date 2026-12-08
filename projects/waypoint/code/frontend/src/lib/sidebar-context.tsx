'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'learnstuff-sidebar-hidden';

interface SidebarState {
  /** True when the sidebar is tucked away and the page has the whole width. */
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarState | null>(null);

/** Whether the sidebar is hidden, so wide pages (the map, Home) can use the full canvas. Remembered on this device only. */
export function SidebarProvider({ children }: { children: ReactNode }) {
  const [hidden, setHiddenState] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === '1') setHiddenState(true);
    } catch {
      // storage blocked: the sidebar simply starts open each visit
    }
  }, []);

  const setHidden = useCallback((next: boolean) => {
    setHiddenState(next);
    try {
      localStorage.setItem(KEY, next ? '1' : '0');
    } catch {
      // not remembered, still works
    }
  }, []);

  const toggle = useCallback(() => setHidden(!hidden), [hidden, setHidden]);
  const value = useMemo(() => ({ hidden, setHidden, toggle }), [hidden, setHidden, toggle]);
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar(): SidebarState {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useSidebar must be used inside SidebarProvider');
  return ctx;
}

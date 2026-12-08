'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const KEY = 'learnstuff-side-notes-open';

interface DockState {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

const DockContext = createContext<DockState | null>(null);

/** Whether the side-notes panel is showing. Remembered between visits, on this device only. */
export function DockProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === '1') setOpenState(true);
    } catch {
      // storage blocked: the panel simply starts closed each visit
    }
  }, []);

  const setOpen = useCallback((next: boolean) => {
    setOpenState(next);
    try {
      localStorage.setItem(KEY, next ? '1' : '0');
    } catch {
      // not remembered, still works
    }
  }, []);

  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);
  const value = useMemo(() => ({ open, setOpen, toggle }), [open, setOpen, toggle]);
  return <DockContext.Provider value={value}>{children}</DockContext.Provider>;
}

export function useDock(): DockState {
  const ctx = useContext(DockContext);
  return ctx ?? { open: false, setOpen: () => {}, toggle: () => {} };
}

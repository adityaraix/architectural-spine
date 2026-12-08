'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api-client';
import type { Space } from '@/types/api';

interface SpaceContextValue {
  spaces: Space[];
  /** The space every page works in. Null only while loading, or when there are none. */
  space: Space | null;
  loading: boolean;
  /** Switch the space the app works in, and remember it for next time. */
  select: (id: string) => Promise<void>;
  /** Re-read the list (after creating, renaming or deleting a space). */
  refresh: () => Promise<void>;
}

const SpaceContext = createContext<SpaceContextValue | null>(null);

/**
 * Holds the person's spaces and which one is current, so switching updates
 * every page at once instead of each page deciding for itself. The current
 * space is saved on the profile, so it is the same on the next visit and on
 * another device.
 */
export function SpaceProvider({ children }: { children: ReactNode }) {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [list, profile] = await Promise.all([
        api.get<Space[]>('/spaces'),
        api.get<{ defaultSpaceId: string | null }>('/profile').catch(() => ({ defaultSpaceId: null })),
      ]);
      setSpaces(list);
      setCurrentId((current) => (current && list.some((s) => s.id === current) ? current : (profile.defaultSpaceId ?? list[0]?.id ?? null)));
    } catch {
      // Signed out, or the server is unreachable: no spaces. The guard decides where that sends the person.
      setSpaces([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const select = useCallback(async (id: string) => {
    setCurrentId(id); // switch at once; saving it can happen behind the scenes
    await api.patch('/profile', { defaultSpaceId: id }).catch(() => undefined);
  }, []);

  const value = useMemo<SpaceContextValue>(() => {
    const space = spaces.find((s) => s.id === currentId) ?? spaces[0] ?? null;
    return { spaces, space, loading, select, refresh };
  }, [spaces, currentId, loading, select, refresh]);

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}

export function useSpaces(): SpaceContextValue {
  const ctx = useContext(SpaceContext);
  if (!ctx) throw new Error('useSpaces must be used inside <SpaceProvider>');
  return ctx;
}

/** The current space. Every page that works on "your stuff" uses this. */
export function useDefaultSpace() {
  const { space, loading } = useSpaces();
  return { space, loading };
}

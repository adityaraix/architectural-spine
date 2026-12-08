'use client';

import { useRouter } from 'next/navigation';
import { useCallback, type MouseEvent } from 'react';
import { readMotionEnv, travelAllowed } from './motion';

/** How a move should feel: forward along the path, back, into a branch, or out to the parent. */
export type TravelKind = 'next' | 'back' | 'in' | 'out';

/** Longest the old page is held while the new one loads. After this the move simply completes. */
const MAX_HOLD_MS = 1000;

let release: (() => void) | null = null;

/** The topic page calls this once the new topic is on screen, which lets the animation play. */
export function finishTravel() {
  release?.();
  release = null;
}

type ViewDoc = Document & { startViewTransition?: (update: () => Promise<void> | void) => { finished: Promise<void> } };

/**
 * Navigates with a View Transition when the browser supports it and motion is welcome; otherwise it is a plain
 * navigation. Nothing here downloads anything: the effect is the browser animating two snapshots with CSS.
 */
export function useTravel() {
  const router = useRouter();

  const go = useCallback(
    (href: string, kind: TravelKind) => {
      const doc = document as ViewDoc;
      if (!doc.startViewTransition || !travelAllowed(readMotionEnv())) {
        router.push(href);
        return;
      }
      const root = document.documentElement;
      root.dataset.travel = kind;
      const t = doc.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            release = resolve;
            router.push(href);
            window.setTimeout(finishTravel, MAX_HOLD_MS);
          }),
      );
      const clear = () => {
        delete root.dataset.travel;
      };
      t.finished.then(clear, clear);
    },
    [router],
  );

  /** For a link's onClick: plain left-clicks travel, anything else (new tab, modifier keys) behaves normally. */
  const onClick = useCallback(
    (href: string, kind: TravelKind) => (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go(href, kind);
    },
    [go],
  );

  return { go, onClick };
}

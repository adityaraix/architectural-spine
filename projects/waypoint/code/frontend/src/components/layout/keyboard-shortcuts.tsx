'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { openCaptureSheet, openSearchPalette } from '@/lib/events';
import { useDock } from '@/lib/dock-context';
import { useSidebar } from '@/lib/sidebar-context';
import { Dialog, isAnyDialogOpen } from '@/components/ui/dialog';

const GO_CHORD_TIMEOUT_MS = 800;

const GO_ROUTES: Record<string, string> = {
  t: '/today',
  m: '/map',
  p: '/projects',
  n: '/notes',
  i: '/inbox',
  o: '/goals',
  r: '/resources',
  w: '/week',
  h: '/history',
  f: '/reflect',
  a: '/ask',
  x: '/tools',
};

const GO_LABELS: Record<string, string> = { t: 'Today', m: 'Map', p: 'Projects', n: 'Notes', i: 'Inbox', o: 'Goals', r: 'Resources', w: 'This week', h: 'History', f: 'Reflect', a: 'Ask', x: 'Tools' };

const SHORTCUTS: Array<[string, string]> = [
  ['Cmd/Ctrl + K', 'Search'],
  ['Cmd/Ctrl + J', 'Ask about this page'],
  ['/', 'Search'],
  ['c', 'Capture a thought'],
  ['n', 'Open or close side notes'],
  ['[', 'Hide or show the sidebar (full canvas)'],
  ['?', 'Show this help'],
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
}

export function KeyboardShortcuts() {
  const router = useRouter();
  const { toggle: toggleDock } = useDock();
  const { toggle: toggleSidebar } = useSidebar();
  const [helpOpen, setHelpOpen] = useState(false);
  const awaitingGoTarget = useRef(false);
  const goTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      // Escape belongs to whichever dialog is open (the Dialog handles it); the single-key shortcuts below
      // must not fire behind a dialog, for example "c" or "n" while typing a search.
      if (event.defaultPrevented || isAnyDialogOpen()) return;
      if (isTypingTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;

      if (awaitingGoTarget.current) {
        awaitingGoTarget.current = false;
        if (goTimeout.current) clearTimeout(goTimeout.current);
        const route = GO_ROUTES[event.key];
        if (route) {
          event.preventDefault();
          router.push(route);
        }
        return;
      }

      if (event.key === 'g') {
        awaitingGoTarget.current = true;
        goTimeout.current = setTimeout(() => {
          awaitingGoTarget.current = false;
        }, GO_CHORD_TIMEOUT_MS);
        return;
      }

      if (event.key === 'c') {
        event.preventDefault();
        openCaptureSheet();
      } else if (event.key === 'n') {
        event.preventDefault();
        toggleDock();
      } else if (event.key === '[') {
        event.preventDefault();
        toggleSidebar();
      } else if (event.key === '/') {
        event.preventDefault();
        openSearchPalette();
      } else if (event.key === '?') {
        event.preventDefault();
        setHelpOpen(true);
      }
    }

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [router, toggleDock, toggleSidebar]);

  return (
    <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} label="Keyboard shortcuts" size="md">
      <div className="space-y-5 p-7">
        <h2 className="eyebrow">Keyboard shortcuts</h2>
        <dl className="space-y-3">
          {SHORTCUTS.map(([keys, description]) => (
            <div key={keys} className="flex flex-col gap-1.5 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <dt className="text-muted-fg">{description}</dt>
              <dd className="glass-key w-fit max-w-full flex-shrink-0 break-words px-2 py-1 font-mono text-xs text-fg">{keys}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-2.5 border-t border-[var(--glass-edge)] pt-4">
          <p className="text-sm text-muted-fg">
            Go to a page: press <kbd className="glass-key px-1.5 py-0.5 font-mono text-xs text-fg">g</kbd> then
          </p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            {Object.keys(GO_ROUTES).map((key) => (
              <li key={key} className="flex items-center gap-2">
                <kbd className="glass-key w-6 flex-shrink-0 py-0.5 text-center font-mono text-xs text-fg">{key}</kbd>
                <span className="truncate text-muted-fg">{GO_LABELS[key]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Dialog>
  );
}

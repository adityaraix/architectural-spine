'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from './sidebar';
import { BottomTabs } from './bottom-tabs';
import { MobileHeader } from './mobile-header';
import { CaptureButton } from '@/components/capture/capture-button';
import { NotesDock } from '@/components/notes/notes-dock';
import { SearchPalette } from '@/components/search/search-palette';
import { AskPanel } from '@/components/ask/ask-panel';
import { KeyboardShortcuts } from './keyboard-shortcuts';
import { SectionTabs } from './section-tabs';
import { useSidebar } from '@/lib/sidebar-context';

/** Pages that make good use of the whole width when the sidebar is tucked away. */
const WIDE = ['/map', '/today'];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const sidebar = useSidebar();
  const wide = WIDE.includes(pathname);
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="fixed left-2 top-2 z-50 -translate-y-16 rounded-md bg-accent px-3 py-2 text-sm text-accent-fg transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Sidebar />
      <main id="main-content" className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-24">
        <MobileHeader />
        <div
          key={pathname}
          className={`mx-auto animate-rise-in px-5 py-8 transition-[max-width] duration-300 md:px-10 md:py-12 ${
            wide ? (sidebar.hidden ? 'max-w-[110rem]' : 'max-w-[84rem]') : 'max-w-[46rem]'
          }`}
        >
          <SectionTabs />
          {children}
        </div>
      </main>
      {sidebar.hidden && (
        <button
          type="button"
          onClick={sidebar.toggle}
          aria-label="Show sidebar"
          title="Show sidebar ( [ )"
          className="fixed left-3 top-3 z-30 hidden animate-fade-in rounded-md border border-border bg-bg/90 p-2 text-muted-fg shadow-soft backdrop-blur transition-colors hover:text-fg md:block"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[18px] w-[18px]" aria-hidden>
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <path d="M9 4v16" />
          </svg>
        </button>
      )}
      <NotesDock />
      <BottomTabs />
      <CaptureButton />
      <SearchPalette />
      <AskPanel />
      <KeyboardShortcuts />
    </div>
  );
}

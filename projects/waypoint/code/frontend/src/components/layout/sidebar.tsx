'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { NAV_GROUPS, groupFor } from './nav-items';
import { NavGlyph } from './nav-icons';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Icon } from '@/components/ui/icon';
import { useDock } from '@/lib/dock-context';
import { useSidebar } from '@/lib/sidebar-context';
import { openAskPanel, openCaptureSheet, openSearchPalette } from '@/lib/events';
import { logout } from '@/lib/auth-client';
import { SpaceSwitcher } from './space-switcher';
import { Wordmark } from './wordmark';

const ROW = 'flex w-full items-center gap-3 rounded-md px-3 py-2 text-[14px] transition-colors';
const rowTone = (active: boolean) => (active ? 'bg-surface font-medium text-fg ring-1 ring-border' : 'text-muted-fg hover:bg-muted/70 hover:text-fg');

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const current = groupFor(pathname);
  const dock = useDock();
  const sidebar = useSidebar();

  async function handleLogout() {
    await logout();
    router.push('/login');
    router.refresh();
  }

  return (
    <aside
      aria-label="Sidebar"
      aria-hidden={sidebar.hidden}
      inert={sidebar.hidden}
      className={`sticky top-0 hidden h-dvh flex-shrink-0 overflow-hidden transition-[width,opacity] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] md:block ${sidebar.hidden ? 'w-0 opacity-0' : 'w-[232px] opacity-100'}`}
    >
     <div className="flex h-full w-[232px] flex-col justify-between border-r border-border px-3 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between pr-1">
          <Wordmark className="px-3" />
          <button type="button" onClick={sidebar.toggle} aria-label="Hide sidebar" title="Hide sidebar ( [ )" className="rounded-md p-1.5 text-muted-fg transition-colors hover:bg-muted hover:text-fg">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-[18px] w-[18px]" aria-hidden>
              <rect x="3" y="4" width="18" height="16" rx="2.5" />
              <path d="M9 4v16" />
            </svg>
          </button>
        </div>
        <SpaceSwitcher />
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={openCaptureSheet}
            className="flex w-full items-center gap-3 rounded-md bg-accent px-3 py-2 text-[14px] font-medium text-accent-fg transition-opacity hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Icon name="plus" className="h-[18px] w-[18px]" />
            <span className="flex-1 text-left">Capture</span>
            <kbd className="rounded-sm border border-accent-fg/40 px-1 font-mono text-micro">C</kbd>
          </button>
          <button type="button" onClick={openSearchPalette} className={`${ROW} ${rowTone(false)}`}>
            <Icon name="search" className="h-[18px] w-[18px]" />
            <span className="flex-1 text-left">Search</span>
            <kbd className="rounded-sm border border-border px-1 font-mono text-micro text-muted-fg">⌘K</kbd>
          </button>
          <button type="button" onClick={() => openAskPanel()} className={`${ROW} ${rowTone(false)}`}>
            <Icon name="ask" className="h-[18px] w-[18px]" />
            <span className="flex-1 text-left">Ask AI</span>
            <kbd className="rounded-sm border border-border px-1 font-mono text-micro text-muted-fg">⌘J</kbd>
          </button>
        </div>
        <nav className="space-y-0.5" aria-label="Main">
          {NAV_GROUPS.map((group) => {
            const active = current?.key === group.key;
            return (
              <Link key={group.key} href={group.href} aria-current={active ? 'page' : undefined} className={`${ROW} ${rowTone(active)}`}>
                <NavGlyph name={group.icon} />
                <span className="flex-1">{group.label}</span>
                {active && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1">
        <button type="button" onClick={dock.toggle} aria-pressed={dock.open} className={`${ROW} ${rowTone(dock.open)}`}>
          <Icon name="panel" className="h-[18px] w-[18px]" />
          <span className="flex-1 text-left">Side notes</span>
          <kbd className="rounded-sm border border-border px-1 font-mono text-micro text-muted-fg">N</kbd>
        </button>
        <Link href="/settings" aria-current={pathname.startsWith('/settings') ? 'page' : undefined} className={`${ROW} ${rowTone(pathname.startsWith('/settings'))}`}>
          <Icon name="key" className="h-[18px] w-[18px]" />
          <span className="flex-1">Settings</span>
        </Link>
        <div className="px-1 pt-3">
          <ThemeToggle />
        </div>
        <button type="button" onClick={handleLogout} className={`${ROW} ${rowTone(false)}`}>
          <Icon name="logout" className="h-[18px] w-[18px]" />
          <span className="flex-1 text-left">Sign out</span>
        </button>
        <p className="px-3 pt-1 text-label text-muted-fg">
          Press <kbd className="rounded-sm border border-border px-1 font-mono">?</kbd> for shortcuts
        </p>
      </div>
     </div>
    </aside>
  );
}

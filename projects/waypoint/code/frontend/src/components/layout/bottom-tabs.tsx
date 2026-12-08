'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_GROUPS, groupFor } from './nav-items';
import { NavGlyph } from './nav-icons';

/**
 * The phone's main navigation: the four places to go. Search, Capture and the menu live in the header
 * (see MobileHeader), so nothing floats over the page and the bar only ever holds destinations.
 */
export function BottomTabs() {
  const pathname = usePathname();
  const current = groupFor(pathname);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Main"
    >
      {NAV_GROUPS.map((group) => {
        const active = current?.key === group.key;
        return (
          <Link
            key={group.key}
            href={group.href}
            aria-current={active ? 'page' : undefined}
            className={`relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 text-micro font-medium uppercase tracking-[0.06em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 ${active ? 'text-fg' : 'text-muted-fg'}`}
          >
            {active && <span aria-hidden className="absolute top-1 h-1 w-1 rounded-full bg-signal" />}
            <NavGlyph name={group.icon} className="h-5 w-5" />
            {group.label}
          </Link>
        );
      })}
    </nav>
  );
}

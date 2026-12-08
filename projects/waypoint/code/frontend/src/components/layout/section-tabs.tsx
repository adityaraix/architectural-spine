'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { groupFor, isPageActive } from './nav-items';
import { useEffect, useState } from 'react';
import { useIndicator } from '@/lib/use-indicator';
import { hasStarted } from '@/lib/experience';

/** Moves between the pages of the current group (for example Map, Goals, Resources). Hidden for single-page groups and Settings. */
export function SectionTabs() {
  const pathname = usePathname();
  const group = groupFor(pathname);
  const activePage = group?.pages.find((p) => isPageActive(pathname, p.href));
  const indicator = useIndicator(activePage?.href);
  const [started, setStarted] = useState(true);
  useEffect(() => setStarted(hasStarted()), [pathname]);
  if (!group || group.pages.length < 2) return null;
  // A newcomer's Home is just the next step: the other Home pages (week, history, reflect) mean nothing before a first session.
  if (pathname === '/today' && !started) return null;

  return (
    <nav aria-label={`${group.label} sections`} ref={indicator.container as React.RefObject<HTMLElement>} className="relative -mx-1 mb-8 flex gap-6 overflow-x-auto border-b border-border px-1">
      {group.pages.map((page) => {
        const active = isPageActive(pathname, page.href);
        return (
          <Link
            key={page.href}
            ref={indicator.register(page.href)}
            href={page.href}
            aria-current={active ? 'page' : undefined}
            className={`whitespace-nowrap pb-3 text-sm transition-colors ${active ? 'font-medium text-fg' : 'text-muted-fg hover:text-fg'}`}
          >
            {page.label}
          </Link>
        );
      })}
      {indicator.box && <span aria-hidden className="absolute bottom-0 h-0.5 bg-fg transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)]" style={{ left: indicator.box.left, width: indicator.box.width }} />}
    </nav>
  );
}

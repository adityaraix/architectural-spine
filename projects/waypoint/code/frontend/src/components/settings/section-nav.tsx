'use client';

import type { KeyboardEvent } from 'react';
import { SECTIONS, type SectionId } from './sections';

/**
 * Section switcher. A real <nav> of links so it works without script and from the keyboard (Tab, Enter; arrow keys
 * also move between sections). Vertical and sticky on desktop; a horizontal scroll-snap strip on a phone.
 */
export function SectionNav({ active, onSelect }: { active: SectionId; onSelect: (id: SectionId) => void }) {
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = SECTIONS.findIndex((s) => s.id === active);
    let next = index;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = SECTIONS.length - 1;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % SECTIONS.length;
    else next = (index - 1 + SECTIONS.length) % SECTIONS.length;
    onSelect(SECTIONS[next].id);
    requestAnimationFrame(() => document.getElementById(`settings-nav-${SECTIONS[next].id}`)?.focus());
  }

  return (
    <nav aria-label="Settings sections" onKeyDown={onKeyDown} className="-mx-4 md:sticky md:top-6 md:mx-0 md:w-52 md:flex-shrink-0 md:self-start">
      <ul className="flex snap-x snap-mandatory gap-1 overflow-x-auto px-4 pb-1 md:flex-col md:overflow-visible md:px-0 md:pb-0">
        {SECTIONS.map((s) => {
          const current = s.id === active;
          return (
            <li key={s.id} className="flex-shrink-0 snap-start">
              <a
                id={`settings-nav-${s.id}`}
                href={`#${s.id}`}
                aria-current={current ? 'page' : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  onSelect(s.id);
                }}
                className={`flex min-h-10 items-center whitespace-nowrap rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 md:whitespace-normal ${
                  current ? 'border-fg bg-fg font-medium text-bg' : 'border-border text-muted-fg hover:border-fg/50 hover:text-fg'
                }`}
              >
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

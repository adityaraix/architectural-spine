'use client';

import { useState } from 'react';
import { openCaptureSheet, openSearchPalette } from '@/lib/events';
import { Icon, type IconName } from '@/components/ui/icon';
import { MoreSheet } from './more-sheet';
import { Wordmark } from './wordmark';

function HeaderButton({ label, icon, onClick, expanded }: { label: string; icon: IconName; onClick: () => void; expanded?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-haspopup={expanded === undefined ? undefined : 'dialog'}
      className="flex h-11 w-11 items-center justify-center rounded-md text-fg transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      <Icon name={icon} className="h-5 w-5" />
    </button>
  );
}

/**
 * The phone's top bar: the brand on the left; Search, Capture and the menu (space, side notes, settings, theme,
 * sign out) on the right. Capture used to be a floating button that covered page content.
 */
export function MobileHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-bg/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
        <div className="flex h-14 items-center">
          <Wordmark />
        </div>
        <div className="-mr-2 flex items-center">
          <HeaderButton label="Search" icon="search" onClick={openSearchPalette} />
          <HeaderButton label="Capture a thought" icon="plus" onClick={openCaptureSheet} />
          <HeaderButton label="Menu" icon="menu" onClick={() => setMenuOpen(true)} expanded={menuOpen} />
        </div>
      </header>
      {menuOpen && <MoreSheet onClose={() => setMenuOpen(false)} />}
    </>
  );
}

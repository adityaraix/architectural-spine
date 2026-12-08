'use client';

import { useEffect, useState } from 'react';
import { OPEN_CAPTURE_EVENT } from '@/lib/events';
import { useDock } from '@/lib/dock-context';
import { useSidebar } from '@/lib/sidebar-context';
import { Icon } from '@/components/ui/icon';
import { CaptureSheet } from './capture-sheet';

export function CaptureButton() {
  const [open, setOpen] = useState(false);
  const dock = useDock();
  const sidebar = useSidebar();

  useEffect(() => {
    function handleOpenEvent() {
      setOpen(true);
    }
    window.addEventListener(OPEN_CAPTURE_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_CAPTURE_EVENT, handleOpenEvent);
  }, []);

  return (
    <>
      {/* Capture lives in the sidebar (desktop) and the top bar (phone). A floating button only appears when the
          desktop sidebar is tucked away for the full canvas, so it never covers page content on a phone. */}
      {sidebar.hidden && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Capture a thought"
          className={`capture-fab fixed bottom-8 right-8 z-30 hidden h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-fg shadow-lift transition-[right] duration-200 hover:opacity-85 md:flex ${dock.open ? 'lg:right-[392px]' : ''}`}
        >
          <Icon name="plus" className="h-5 w-5" />
        </button>
      )}
      {open && <CaptureSheet onClose={() => setOpen(false)} />}
    </>
  );
}

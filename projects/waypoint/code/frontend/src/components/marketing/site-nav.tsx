'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '@/components/layout/logo';
import { NAV_LINKS } from './landing-logic';
import './marketing.css';

const linkClass = 'rounded-sm px-2 py-1.5 text-small text-muted-fg transition-colors hover:text-fg';

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    menuRef.current?.querySelector<HTMLElement>('a')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={`sticky top-0 z-40 border-b transition-colors ${scrolled || open ? 'border-border bg-bg/90 backdrop-blur' : 'border-transparent bg-bg'}`}>
      <div className="mx-auto flex h-14 max-w-page-wide items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 rounded-sm text-fg" aria-label="Waypoint, back to the top">
          <Logo size={26} />
          <span className="font-display text-[18px] font-bold leading-none tracking-wide min-[360px]:text-[22px]">WAYPOINT</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={linkClass}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link href="/login" className="hidden rounded-md px-3 py-2 text-small font-medium text-fg transition-colors hover:bg-muted sm:inline-flex">
            Sign in
          </Link>
          <Link href="/signup" className="inline-flex items-center whitespace-nowrap rounded-md bg-accent px-3.5 py-2 text-small font-medium text-accent-fg transition hover:opacity-85">
            Get started
          </Link>
          <button
            ref={buttonRef}
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-fg transition-colors hover:bg-muted lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /> : <path d="M2.5 5h11M2.5 11h11" />}
            </svg>
          </button>
        </div>
      </div>

      <div id="mobile-menu" ref={menuRef} hidden={!open} className="border-t border-border bg-bg lg:hidden">
        <nav aria-label="Mobile" className="mx-auto flex max-w-page-wide flex-col px-4 py-3 sm:px-6">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md px-2 py-3 text-sm text-fg hover:bg-muted">
              {l.label}
            </a>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="rounded-md px-2 py-3 text-sm text-fg hover:bg-muted sm:hidden">
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

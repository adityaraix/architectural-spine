'use client';

import { useEffect, useState } from 'react';
import { Mark, MenuIcon } from './icons';
import { PORTFOLIO_URL } from '@/lib/links';
import { GitHubButton } from './link-buttons';

const LINKS = [
  { id: 'how', label: 'How it works' },
  { id: 'features', label: 'Features' },
  { id: 'demo', label: 'Try it' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'install', label: 'Install' },
];

export function Nav() {
  const [active, setActive] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // Underline the section that is currently in the middle of the screen.
  useEffect(() => {
    const sections = LINKS.map((l) => document.getElementById(l.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="nav">
      <div className="wrap nav-row">
        <a className="logo" href="#top" aria-label="Claude Control Center, back to top">
          <Mark />
          <span>
            claude<b>·</b>control<b>·</b>center
          </span>
        </a>
        <nav aria-label="Sections" className={`nav-links${open ? ' open' : ''}`} id="nav-links">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} aria-current={active === l.id ? 'true' : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-end">
          <a className="back-link" href={PORTFOLIO_URL} aria-label="Back to portfolio">
            <span aria-hidden="true">← </span>Portfolio
          </a>
          <GitHubButton small label="GitHub" />
          <button type="button" className="btn sm icon nav-toggle" aria-expanded={open} aria-controls="nav-links" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
            <MenuIcon open={open} />
          </button>
        </div>
      </div>
    </header>
  );
}

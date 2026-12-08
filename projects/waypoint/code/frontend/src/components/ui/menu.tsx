'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export interface MenuItem {
  label: string;
  /** A short line under the label. */
  description?: string;
  /** Navigates. Use `onSelect` for an action instead. */
  href?: string;
  onSelect?: () => void;
}

/**
 * A dropdown of actions (a "menu button"): Arrow keys move, Home/End jump, Escape closes and returns focus to the
 * button, clicking elsewhere closes. Items are links (`href`) or actions (`onSelect`).
 */
export function Menu({ label, items, align = 'left', className = '', icon }: { label: string; items: MenuItem[]; align?: 'left' | 'right'; className?: string; icon?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const itemEls = () => [...(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];

  useEffect(() => {
    if (!open) return;
    itemEls()[0]?.focus();
    function onPointer(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
  }, [open]);

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function onMenuKey(event: React.KeyboardEvent) {
    const els = itemEls();
    const index = els.indexOf(document.activeElement as HTMLElement);
    const move = (i: number) => {
      event.preventDefault();
      els[(i + els.length) % els.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(els.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') close(false);
  }

  const itemClass = 'block w-full rounded-md px-3 py-2 text-left text-sm text-fg transition-colors hover:bg-muted focus:bg-muted focus:outline-none';

  return (
    <div ref={rootRef} className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-fg transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {icon}
        {label}
        <span aria-hidden className={`text-muted-fg transition-transform ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className={`absolute z-40 mt-1.5 w-64 max-w-[calc(100vw-2rem)] animate-pop-in rounded-lg border border-border bg-surface p-1.5 shadow-lift ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {items.map((item) =>
            item.href ? (
              <Link key={item.label} href={item.href} role="menuitem" onClick={() => close(false)} className={itemClass}>
                <span className="block font-medium">{item.label}</span>
                {item.description && <span className="block text-caption text-muted-fg">{item.description}</span>}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  close(true);
                  item.onSelect?.();
                }}
                className={itemClass}
              >
                <span className="block font-medium">{item.label}</span>
                {item.description && <span className="block text-caption text-muted-fg">{item.description}</span>}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

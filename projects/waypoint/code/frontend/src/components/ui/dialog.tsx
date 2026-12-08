'use client';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/**
 * The one modal for the whole app: capture, search, shortcuts help, confirmations and the phone
 * "More" sheet all use it, so they behave the same way.
 *
 *  - `role="dialog"` (or `alertdialog`) with `aria-modal` and an accessible name
 *  - focus moves in on open, is trapped while open, and returns to where it was on close
 *  - Escape closes only the top-most dialog
 *  - the page behind does not scroll
 *  - app-wide single-key shortcuts pause while any dialog is open (see `isAnyDialogOpen`)
 */

const stack: symbol[] = [];
let scrollLocks = 0;

// Where focus was before a dialog took it. React's `autoFocus` moves focus into the dialog during the same
// commit that mounts it, which is before any effect can read `document.activeElement`. So the last element
// focused outside a modal is tracked continuously instead.
let lastFocusedOutside: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener(
    'focusin',
    (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && !target.closest('[aria-modal="true"]')) lastFocusedOutside = target;
    },
    true,
  );
}

/** True while at least one dialog is open. Global keyboard shortcuts check this before acting. */
export function isAnyDialogOpen(): boolean {
  return stack.length > 0;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** The elements inside `root` that a person can tab to, in order. */
export function focusableWithin(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => {
    if (el.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

type Placement = 'center' | 'top' | 'bottom' | 'right';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const SIZE: Record<Size, string> = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-xl', xl: 'max-w-[44rem]' };

const PLACEMENT: Record<Placement, string> = {
  center: 'items-center justify-center p-4',
  // A drawer from the right edge, full height (the contextual Ask panel).
  right: 'items-stretch justify-end p-0 md:p-3',
  top: 'items-start justify-center px-4 pt-[14vh]',
  // A sheet from the bottom edge on a phone, a centred dialog from `md` up.
  bottom: 'items-end justify-center p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:items-center md:p-6',
};

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** The accessible name. Required: an unnamed dialog is announced as just "dialog". */
  label: string;
  size?: Size;
  placement?: Placement;
  /** `alertdialog` for confirmations that interrupt the person. */
  role?: 'dialog' | 'alertdialog';
  /** What to focus first. Defaults to the first focusable element. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Clicking the dimmed backdrop closes the dialog. Default true. */
  closeOnScrim?: boolean;
  /** Extra classes for the panel. Use sparingly; the panel already has the shared look. */
  className?: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, label, size = 'lg', placement = 'center', role = 'dialog', initialFocus, closeOnScrim = true, className = '', children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(Symbol('dialog'));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = idRef.current;
    const panel = panelRef.current;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // First dialog: return to what was focused outside. A dialog opened from inside another returns to its opener.
    const previous = stack.length === 0 ? (lastFocusedOutside && lastFocusedOutside.isConnected ? lastFocusedOutside : active) : active && !panel?.contains(active) ? active : lastFocusedOutside;
    stack.push(id);
    scrollLocks += 1;
    if (scrollLocks === 1) document.body.style.overflow = 'hidden';

    // Wait a frame so autoFocus inside the panel and the entrance animation do not fight us.
    const raf = requestAnimationFrame(() => {
      if (!panel || panel.contains(document.activeElement)) return;
      (initialFocus?.current ?? focusableWithin(panel)[0] ?? panel).focus();
    });

    function onKeyDown(event: KeyboardEvent) {
      if (stack[stack.length - 1] !== id) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const items = focusableWithin(panel);
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (!panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown, true);
      const index = stack.indexOf(id);
      if (index !== -1) stack.splice(index, 1);
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = '';
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [open, initialFocus]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`glass-scrim fixed inset-0 z-50 flex animate-fade-in ${PLACEMENT[placement]}`}
      onMouseDown={(event) => {
        if (closeOnScrim && event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={panelRef} role={role} aria-modal="true" aria-label={label} tabIndex={-1} className={`glass-panel w-full animate-pop-in focus:outline-none ${SIZE[size]} ${className}`}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

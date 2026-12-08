'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface ToastInput {
  message: string;
  /** `error` is announced immediately to screen readers and is styled as a problem. */
  tone?: 'default' | 'success' | 'error';
  /** Optional one-tap action, such as "Undo". */
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  /** Milliseconds before it goes away. Toasts with an action stay longer by default. */
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<{ show: (toast: ToastInput) => void } | null>(null);

/** Quiet confirmations at the bottom of the screen. One at a time; a new one replaces the old. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const counter = useRef(0);

  const show = useCallback((input: ToastInput) => {
    counter.current += 1;
    setToast({ ...input, id: counter.current });
  }, []);

  useEffect(() => {
    if (!toast) return;
    // Errors stay a little longer: they say something went wrong and may need reading twice.
    const timer = setTimeout(() => setToast((current) => (current?.id === toast.id ? null : current)), toast.duration ?? (toast.onAction || toast.tone === 'error' ? 7000 : 3500));
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-6" role="status" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : undefined}
            className={`pointer-events-auto flex max-w-md animate-pop-in items-center gap-3 rounded-lg px-4 py-3 text-sm shadow-lift ${
              toast.tone === 'error' ? 'bg-danger text-accent-fg' : 'bg-fg text-bg'
            }`}
          >
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={async () => {
                  const action = toast.onAction;
                  setToast(null);
                  await action?.();
                }}
                className={`-mr-1 rounded-md border px-2.5 py-1 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  toast.tone === 'error' ? 'border-accent-fg/40 hover:bg-accent-fg/15' : 'border-bg/40 hover:bg-bg/15'
                }`}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  // Outside a provider (a test, a page rendered alone) a toast is simply not shown.
  return context ?? { show: () => {} };
}

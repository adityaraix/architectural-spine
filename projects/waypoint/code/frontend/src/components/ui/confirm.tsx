'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from './button';
import { Dialog } from './dialog';

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` for anything that deletes or cannot be undone. */
  tone?: 'default' | 'danger';
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

interface Pending {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

/**
 * Replaces `window.confirm`: an accessible, themed dialog that resolves to true or false.
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: 'Delete this note?', tone: 'danger', confirmLabel: 'Delete' }))) return;
 *
 * Focus starts on Cancel, so pressing Enter by reflex never deletes anything.
 */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback<Confirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        // A second request while one is open cancels the first rather than stacking dialogs.
        setPending((current) => {
          current?.resolve(false);
          return { options, resolve };
        });
      }),
    [],
  );

  const settle = useCallback((confirmed: boolean) => {
    setPending((current) => {
      current?.resolve(confirmed);
      return null;
    });
  }, []);

  const value = useMemo(() => confirm, [confirm]);
  const options = pending?.options;
  const danger = options?.tone === 'danger';

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Dialog open={!!pending} onClose={() => settle(false)} label={options?.title ?? 'Confirm'} role="alertdialog" size="sm" initialFocus={cancelRef}>
        {options && (
          <div className="space-y-5 p-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight text-fg">{options.title}</h2>
              {options.message && <div className="text-sm leading-relaxed text-muted-fg">{options.message}</div>}
            </div>
            <div className="flex justify-end gap-2">
              <Button ref={cancelRef} type="button" variant="ghost" onClick={() => settle(false)}>
                {options.cancelLabel ?? 'Cancel'}
              </Button>
              <Button type="button" variant={danger ? 'danger' : 'primary'} onClick={() => settle(true)}>
                {options.confirmLabel ?? (danger ? 'Delete' : 'Confirm')}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return confirm;
}

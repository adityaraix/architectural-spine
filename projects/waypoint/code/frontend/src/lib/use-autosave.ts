'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface AutosaveOptions<T> {
  /**
   * Writes one value. Resolve with `false` when there was nothing worth writing (the status goes back to idle).
   * Reject to report a failure: the value is kept and retried on the next change or `retry()`.
   * The latest function is always used, so it may close over fresh state.
   */
  save: (value: T) => Promise<void | false>;
  /** Quiet time after the last `push` before writing. */
  delay?: number;
  /** Combines an unsaved value with a newer one (default: the newer one wins). Use it for partial patches. */
  merge?: (older: T, newer: T) => T;
  /** What the status shows while a change waits for its write. */
  dirtyStatus?: 'saving' | 'idle';
}

export interface Autosave<T> {
  status: AutosaveStatus;
  /** Records the latest value and (re)starts the quiet-time timer. */
  push: (value: T) => void;
  /** Writes anything waiting now. Resolves when every earlier write has finished. Safe to call at any time. */
  flush: () => Promise<void>;
  /** Tries the failed write again. */
  retry: () => Promise<void>;
  /** Forgets anything waiting (the thing it belonged to was deleted or discarded). */
  discard: () => void;
  /** Sets the status without writing, for example to `idle` when a different document is opened. */
  reset: (status?: AutosaveStatus) => void;
  /** True while a value is waiting to be written. */
  hasPending: () => boolean;
}

/**
 * One autosave for every editor: debounce, a queue of the latest value (writes never overlap and never go out of
 * order), a flush when the owner unmounts, and a status that includes `error` with a way to retry.
 */
export function useAutosave<T>({ save, delay = 600, merge, dirtyStatus = 'saving' }: AutosaveOptions<T>): Autosave<T> {
  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const saveRef = useRef(save);
  const mergeRef = useRef(merge);
  saveRef.current = save;
  mergeRef.current = merge;
  const dirtyRef = useRef(dirtyStatus);
  dirtyRef.current = dirtyStatus;

  const pending = useRef<{ value: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const run = async () => {
      const item = pending.current;
      if (!item) return;
      pending.current = null;
      setStatus('saving');
      try {
        const result = await saveRef.current(item.value);
        setStatus((pending.current as { value: T } | null) ? dirtyRef.current : result === false ? 'idle' : 'saved');
      } catch {
        const newer = pending.current as { value: T } | null; // a push may have arrived while writing
        pending.current = newer ? { value: mergeRef.current ? mergeRef.current(item.value, newer.value) : newer.value } : item;
        setStatus('error');
      }
    };
    chain.current = chain.current.then(run);
    return chain.current;
  }, []);

  const push = useCallback(
    (value: T) => {
      const current = pending.current;
      pending.current = { value: current && mergeRef.current ? mergeRef.current(current.value, value) : value };
      setStatus(dirtyRef.current);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    [delay, flush],
  );

  const discard = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
  }, []);

  const reset = useCallback((next: AutosaveStatus = 'idle') => setStatus(next), []);
  const hasPending = useCallback(() => pending.current !== null, []);

  // Don't lose the last moment of typing when the owner goes away.
  useEffect(() => () => void flush(), [flush]);

  return { status, push, flush, retry: flush, discard, reset, hasPending };
}

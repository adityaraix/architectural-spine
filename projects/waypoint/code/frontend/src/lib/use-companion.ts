'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api-client';
import type { CompanionAction, CompanionReply, ManualRequest } from '@/types/api';

export interface Turn {
  role: 'user' | 'assistant';
  content: string;
  actions?: CompanionAction[];
  provider?: string;
}

export interface CompanionError {
  message: string;
  needsProvider?: boolean;
}

const MAX_HISTORY = 8;

/**
 * The conversation with the companion, shared by the Ask page and the Ask panel so there is one implementation: what was
 * said, whether it is thinking, what went wrong, and which "add to Today" suggestions were taken. Nothing is stored on the
 * server, and a different space starts a fresh conversation.
 */
export function useCompanion(spaceId: string | undefined) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<CompanionError | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());

  useEffect(() => {
    setTurns([]);
    setError(null);
    setPending(null);
  }, [spaceId]);

  const history = useCallback(() => turns.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content: content.slice(0, 1000) })), [turns]);

  /** `shown` is what the person sees as their message; `message` is what the companion receives (it may carry context). */
  const send = useCallback(
    async (shown: string, message: string = shown): Promise<boolean> => {
      const text = shown.trim();
      if (!spaceId || !text || busy) return false;
      setBusy(true);
      setError(null);
      setPending(text); // their question stays on screen while the answer is written
      try {
        const res = await api.post<CompanionReply>('/ai/companion', { spaceId, message: message.trim(), history: history() });
        setTurns((t) => [...t, { role: 'user', content: text }, { role: 'assistant', content: res.reply, actions: res.actions, provider: res.provider }]);
        return true;
      } catch (err) {
        setError(err instanceof ApiError ? { message: err.message, needsProvider: err.code === 'no_provider' } : { message: 'Something went wrong. Try again.' });
        return false;
      } finally {
        setBusy(false);
        setPending(null);
      }
    },
    [spaceId, busy, history],
  );

  /** A reply the person pasted back from another chatbot (manual mode). */
  const addManualReply = useCallback((asked: string, result: unknown) => {
    const res = result as CompanionReply;
    setTurns((t) => [...t, { role: 'user', content: asked }, { role: 'assistant', content: res.reply, actions: res.actions, provider: res.provider }]);
  }, []);

  const manualSend = useCallback(
    (message: string) => (manual: ManualRequest) => api.post('/ai/companion', { spaceId, message: message.trim(), history: history(), manual }),
    [spaceId, history],
  );

  const addContext = useCallback(
    async (action: CompanionAction, key: string) => {
      if (!spaceId || !action.context) return;
      try {
        await api.post('/context', { spaceId, kind: action.context.kind, text: action.context.text });
        setAdded((s) => new Set(s).add(key));
      } catch (err) {
        setError({ message: err instanceof ApiError ? err.message : 'Could not add that.' });
      }
    },
    [spaceId],
  );

  return { turns, busy, pending, error, added, send, addManualReply, manualSend, addContext, clearError: () => setError(null) };
}

/** Whether any AI service is connected, so the app never offers AI as if it were available when it is not. */
export function useAiStatus(): { loading: boolean; connected: boolean } {
  const [state, setState] = useState<{ loading: boolean; connected: boolean }>({ loading: true, connected: false });
  useEffect(() => {
    let cancelled = false;
    api
      .get<{ enabledProviders: number }>('/ai/status')
      .then((s) => !cancelled && setState({ loading: false, connected: s.enabledProviders > 0 }))
      .catch(() => !cancelled && setState({ loading: false, connected: false }));
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

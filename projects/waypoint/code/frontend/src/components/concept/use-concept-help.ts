'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { ConceptAction, ManualRequest } from '@/types/api';

export interface HelpOutcome<R> {
  action: ConceptAction;
  provider: string;
  result: R;
  /** Set when this came from a saved answer instead of a new request. */
  cached?: { savedAt: string };
}

/**
 * The shared behaviour of the AI buttons on a topic: run an action, show a plain error, and fall back
 * to manual mode when no AI service is connected. Nothing is stored here; what comes back is only shown.
 */
export function useConceptHelp<R>(conceptId: string) {
  const [busy, setBusy] = useState<ConceptAction | null>(null);
  const [outcome, setOutcome] = useState<HelpOutcome<R> | null>(null);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);
  const [manualFor, setManualFor] = useState<ConceptAction | null>(null);

  const call = (action: ConceptAction, manual?: ManualRequest, fresh?: boolean) => api.post('/ai/concept', { action, conceptId, manual, fresh });

  async function run(action: ConceptAction, fresh = false) {
    setBusy(action);
    setError(null);
    setOutcome(null);
    try {
      setOutcome((await call(action, undefined, fresh)) as HelpOutcome<R>);
      setManualFor(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, needsProvider: err.code === 'no_provider' });
        if (err.code === 'no_provider') setManualFor(action);
      } else {
        setError({ message: 'Something went wrong. Try again.' });
      }
    } finally {
      setBusy(null);
    }
  }

  return {
    busy,
    outcome,
    error,
    manualFor,
    run,
    clear: () => setOutcome(null),
    send: (manual: ManualRequest) => call(manualFor!, manual),
    accept: (result: unknown) => {
      setOutcome(result as HelpOutcome<R>);
      setManualFor(null);
      setError(null);
    },
  };
}

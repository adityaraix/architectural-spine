'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { CoachOutcome, Intent, ManualRequest } from '@/types/api';
import { ManualMode } from '@/components/ai/manual-mode';
import { SlowHint } from '@/components/ai/slow-hint';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const INTENT_LABEL: Record<Intent, string> = {
  for_you: 'For you',
  learn: 'Learn',
  practice: 'Practice',
  explore: 'Explore',
  create: 'Create',
  review: 'Review',
};

/**
 * A short written judgement of your week, from your own log. It is asked for, never automatic; today's answer
 * is kept so opening Home costs nothing. It can point at a kind of session, and you decide whether to follow it.
 * The suggestions themselves are still chosen by the app's fixed rules, not by the AI.
 */
export function CoachCard({ spaceId, onTry }: { spaceId: string; onTry: (intent: Intent) => void }) {
  const [outcome, setOutcome] = useState<CoachOutcome | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setOutcome(undefined);
    api
      .get<{ insight: CoachOutcome['insight'] | null } & Partial<CoachOutcome>>(`/ai/coach?spaceId=${spaceId}`)
      .then((r) => !cancelled && setOutcome(r.insight ? (r as CoachOutcome) : null))
      .catch(() => !cancelled && setOutcome(null));
    return () => {
      cancelled = true;
    };
  }, [spaceId]);

  async function ask(fresh = false) {
    setBusy(true);
    setError(null);
    try {
      setOutcome(await api.post<CoachOutcome>('/ai/coach', { spaceId, fresh }));
      setManual(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, needsProvider: err.code === 'no_provider' });
        if (err.code === 'no_provider') setManual(true);
      } else {
        setError({ message: 'Something went wrong. Try again.' });
      }
    } finally {
      setBusy(false);
    }
  }

  if (outcome === undefined) return <Skeleton className="h-28 w-full" />;

  return (
    <section aria-labelledby="coach-heading" className="space-y-3 rounded-lg border border-border bg-surface p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="coach-heading" className="eyebrow">
          Coach
        </h2>
        {outcome && (
          <button type="button" onClick={() => void ask(true)} disabled={busy} className="text-xs text-muted-fg hover:text-fg">
            {busy ? 'Working…' : 'Ask again'}
          </button>
        )}
      </div>

      {outcome ? (
        <div className="animate-rise-in space-y-3">
          <p className="text-[17px] font-semibold leading-snug text-fg">{outcome.insight.headline}</p>
          <ul className="space-y-1.5 text-sm text-muted-fg">
            {outcome.insight.observations.map((o) => (
              <li key={o} className="flex gap-2">
                <span aria-hidden className="mt-2 h-1 w-1 flex-shrink-0 rounded-full bg-muted-fg" />
                {o}
              </li>
            ))}
          </ul>
          <div className="rounded-md bg-muted p-3">
            <p className="eyebrow mb-1">Worth trying</p>
            <p className="text-sm text-fg">{outcome.insight.suggestion.text}</p>
            <Button variant="secondary" className="mt-2 px-3 py-1 text-sm" onClick={() => onTry(outcome.insight.suggestion.intent)}>
              Show {INTENT_LABEL[outcome.insight.suggestion.intent]} ideas
            </Button>
          </div>
          <p className="text-label text-muted-fg">
            {outcome.cached ? 'Saved for today. ' : ''}Written by {outcome.provider} from your own log. It is a view, not a verdict.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-fg">Get a short, honest read on how your week is going, and one thing to try next.</p>
          <Button onClick={() => void ask()} disabled={busy}>
            {busy ? 'Thinking…' : 'Read my week'}
          </Button>
        </div>
      )}

      <SlowHint active={busy} />

      {error && (
        <div className="space-y-1" role="alert">
          <p className="text-sm text-danger">{error.message}</p>
          {error.needsProvider && (
            <p className="text-xs text-muted-fg">
              You can{' '}
              <Link href="/settings/ai" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                connect an AI service
              </Link>
              , or use any chatbot by hand below.
            </p>
          )}
        </div>
      )}
      {manual && (
        <ManualMode
          send={(m: ManualRequest) => api.post('/ai/coach', { spaceId, manual: m })}
          onResult={(r) => {
            setOutcome(r as CoachOutcome);
            setManual(false);
            setError(null);
          }}
        />
      )}
    </section>
  );
}

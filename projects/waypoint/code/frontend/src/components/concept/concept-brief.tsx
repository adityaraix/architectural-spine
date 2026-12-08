'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { readBrief } from '@/lib/brief';
import type { ConceptDetail, ManualRequest, TopicBrief } from '@/types/api';
import { ManualMode } from '@/components/ai/manual-mode';
import { SlowHint } from '@/components/ai/slow-hint';
import { Button } from '@/components/ui/button';

/**
 * What a topic is, in a few lines, so its page is never empty: a definition, the first facts worth knowing and why
 * it matters. It is written once by the AI the first time a topic is opened and kept on the topic; if no AI is
 * connected, or it fails, the person is offered the button (or a chatbot by hand) instead of being asked repeatedly.
 */
export function ConceptBrief({ concept, onChanged }: { concept: ConceptDetail; onChanged: () => void }) {
  const saved = readBrief(concept.metadata);
  const [brief, setBrief] = useState<TopicBrief | null>(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);
  const [manual, setManual] = useState(false);

  async function write(fresh = false) {
    setBusy(true);
    setError(null);
    try {
      const r = await api.post<{ brief: TopicBrief }>('/ai/brief', { conceptId: concept.id, fresh });
      setBrief(r.brief);
      setManual(false);
      onChanged();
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

  // A topic's definition is written when the person asks for it (the button below), never behind their back:
  // opening a page should not start an AI call.
  useEffect(() => {
    setBrief(readBrief(concept.metadata));
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [concept.id]);

  return (
    <section aria-labelledby="brief-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="brief-heading" className="eyebrow">
          What it is
        </h2>
        {brief && (
          <button type="button" onClick={() => void write(true)} disabled={busy} className="text-xs text-muted-fg hover:text-fg">
            {busy ? 'Working…' : 'Redo this'}
          </button>
        )}
      </div>

      {brief ? (
        <div className="animate-rise-in space-y-4 rounded-lg border border-border bg-surface p-5">
          <p className="text-[17px] leading-relaxed text-fg">{brief.definition}</p>
          <ul className="space-y-1.5">
            {brief.keyFacts.map((f) => (
              <li key={f} className="flex gap-3 text-sm text-fg">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-signal" />
                {f}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-fg">
            <span className="text-fg">Why it matters:</span> {brief.whyItMatters}
          </p>
          <p className="text-label text-muted-fg">Written by {brief.writtenBy}. Check anything important against a trusted source.</p>
        </div>
      ) : busy ? (
        <div role="status" aria-label="Writing a short definition" className="space-y-2 rounded-lg border border-border bg-surface p-5">
          <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
          <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <p className="pt-1 text-xs text-muted-fg">Writing a short definition…</p>
          <SlowHint active />
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-dashed border-border p-5">
          <p className="text-sm text-muted-fg">{concept.summary ?? 'No definition yet.'}</p>
          <Button variant="secondary" onClick={() => void write()} disabled={busy}>
            Create a definition and key facts
          </Button>
        </div>
      )}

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
          send={(m: ManualRequest) => api.post('/ai/brief', { conceptId: concept.id, manual: m })}
          onResult={(r) => {
            setBrief((r as { brief: TopicBrief }).brief);
            setManual(false);
            setError(null);
            onChanged();
          }}
        />
      )}
    </section>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import type { AssistAction, ManualRequest, ReflectionAnalysis } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ManualMode } from '@/components/ai/manual-mode';

type Style = 'clearer' | 'shorter' | 'expand';

interface Outcome {
  action: AssistAction;
  provider: string;
  result: unknown;
}

const ACTIONS: Array<{ action: AssistAction; style?: Style; label: string }> = [
  { action: 'summary', label: 'Summarise' },
  { action: 'rewrite', style: 'clearer', label: 'Make clearer' },
  { action: 'rewrite', style: 'shorter', label: 'Make shorter' },
  { action: 'rewrite', style: 'expand', label: 'Expand' },
  { action: 'questions', label: 'Quiz me' },
];

/**
 * Low-stakes AI help on the note you are writing. Nothing changes until you
 * press Insert or Replace, and a replacement can be undone.
 */
export function AssistPanel({
  noteId,
  spaceId,
  isReflection,
  body,
  flush,
  onInsert,
  onReplace,
}: {
  noteId: string;
  spaceId: string | null;
  isReflection: boolean;
  body: string;
  flush: () => Promise<void>;
  onInsert: (markdown: string) => void;
  onReplace: (markdown: string) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);
  const [manual, setManual] = useState<{ action: AssistAction; style: Style } | null>(null);
  /** The text before a Replace, and what it was replaced with: Undo is only offered while the note still reads exactly that. */
  const [replaced, setReplaced] = useState<{ previous: string; next: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const enough = body.trim().length >= 20;

  function request(action: AssistAction, style: Style, manualPayload?: ManualRequest) {
    return api.post('/ai/assist', { action, noteId, style, manual: manualPayload });
  }

  async function run(action: AssistAction, style: Style = 'clearer') {
    setBusy(`${action}:${style}`);
    setError(null);
    setOutcome(null);
    setCopied(false);
    try {
      await flush(); // the server reads the saved note, so save what is on screen first
      setOutcome((await request(action, style)) as Outcome);
      setManual(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, needsProvider: err.code === 'no_provider' });
        if (err.code === 'no_provider') setManual({ action, style });
      } else {
        setError({ message: 'Something went wrong. Try again.' });
      }
    } finally {
      setBusy(null);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const text = outcome && (outcome.action === 'summary' || outcome.action === 'rewrite') ? (outcome.result as { text: string }).text : null;
  const questions = outcome?.action === 'questions' ? (outcome.result as { questions: Array<{ question: string; answer: string }> }).questions : null;
  const analysis = outcome?.action === 'reflection' ? (outcome.result as ReflectionAnalysis) : null;

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="eyebrow">AI help</h2>
        <span className="text-xs text-muted-fg">Nothing changes until you choose to use a result.</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <Button key={a.label} variant="secondary" className="min-h-[40px] px-3 text-xs" disabled={busy !== null || !enough} onClick={() => run(a.action, a.style ?? 'clearer')}>
            {busy === `${a.action}:${a.style ?? 'clearer'}` ? 'Working...' : a.label}
          </Button>
        ))}
        {isReflection && (
          <Button className="min-h-[40px] px-3 text-xs" disabled={busy !== null || !enough} onClick={() => run('reflection')}>
            {busy === 'reflection:clearer' ? 'Working...' : 'Reflect on this'}
          </Button>
        )}
      </div>
      {!enough && <p className="text-xs text-muted-fg">Write a little more first.</p>}

      {error && (
        <div className="space-y-1">
          <p className="text-sm text-danger" role="alert">{error.message}</p>
          {error.needsProvider && (
            <p className="text-xs text-muted-fg">
              You can{' '}
              <Link href="/settings/ai" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                set up a provider
              </Link>{' '}
              (the offline demo needs no key), or use any chatbot by hand below.
            </p>
          )}
        </div>
      )}

      {manual && (
        <ManualMode send={(m) => request(manual.action, manual.style, m)} onResult={(r) => { setOutcome(r as Outcome); setManual(null); setError(null); }} />
      )}

      {outcome && (
        <div className="space-y-3 rounded-md bg-muted p-3">
          <p className="text-xs text-muted-fg">Suggested by {outcome.provider}. Read it before using it.</p>

          {text !== null && (
            <>
              <p className="whitespace-pre-wrap text-sm text-fg">{text}</p>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-[40px] px-3 text-xs" variant="secondary" onClick={() => { onInsert(outcome.action === 'summary' ? `## Summary\n\n${text}` : text); setOutcome(null); }}>
                  Insert below
                </Button>
                {outcome.action === 'rewrite' && (
                  <Button
                    className="min-h-[40px] px-3 text-xs"
                    variant="secondary"
                    onClick={() => {
                      setReplaced({ previous: body, next: text });
                      onReplace(text);
                      setOutcome(null);
                    }}
                  >
                    Replace the note
                  </Button>
                )}
                <Button className="min-h-[40px] px-3 text-xs" variant="ghost" onClick={() => copy(text)}>
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button className="min-h-[40px] px-3 text-xs" variant="ghost" onClick={() => setOutcome(null)}>
                  Discard
                </Button>
              </div>
            </>
          )}

          {questions && (
            <>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-fg">
                {questions.map((q) => (
                  <li key={q.question}>
                    {q.question}
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-accent">Show the answer</summary>
                      <p className="mt-1 text-sm text-muted-fg">{q.answer}</p>
                    </details>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-[40px] px-3 text-xs" variant="secondary" onClick={() => { onInsert(`## Questions\n\n${questions.map((q, i) => `${i + 1}. ${q.question}\n   - ${q.answer}`).join('\n')}`); setOutcome(null); }}>
                  Insert as a section
                </Button>
                <Button className="min-h-[40px] px-3 text-xs" variant="ghost" onClick={() => setOutcome(null)}>
                  Discard
                </Button>
              </div>
            </>
          )}

          {analysis && <ReflectionResult analysis={analysis} spaceId={spaceId} onInsert={(md) => { onInsert(md); setOutcome(null); }} onDiscard={() => setOutcome(null)} />}
        </div>
      )}

      {replaced !== null && body === replaced.next && (
        <p className="text-xs text-muted-fg" role="status">
          The note was replaced.{' '}
          <button
            type="button"
            className="min-h-[40px] text-fg underline decoration-border underline-offset-4 hover:decoration-fg"
            onClick={() => {
              onReplace(replaced.previous);
              setReplaced(null);
            }}
          >
            Undo
          </button>{' '}
          (available until you edit the note)
        </p>
      )}
    </Card>
  );
}

function ReflectionResult({ analysis, spaceId, onInsert, onDiscard }: { analysis: ReflectionAnalysis; spaceId: string | null; onInsert: (md: string) => void; onDiscard: () => void }) {
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  async function add(kind: string, text: string) {
    if (!spaceId) return;
    setError(null);
    try {
      await api.post('/context', { spaceId, kind, text });
      setAdded((current) => new Set(current).add(`${kind}:${text}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add that.');
    }
  }

  const markdown = `## Looking back\n\n${analysis.summary}\n\n**Next experiment:** ${analysis.nextExperiment.title}. ${analysis.nextExperiment.why}`;

  return (
    <div className="space-y-3">
      <p className="text-sm text-fg">{analysis.summary}</p>
      {analysis.themes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {analysis.themes.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
      )}
      {analysis.struggles.length > 0 && (
        <ul className="space-y-1 text-sm">
          {analysis.struggles.map((s) => (
            <li key={s.about + s.note} className="text-fg">
              <span className="font-medium">{s.about}</span> <span className="text-muted-fg">{s.note}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-md border border-border bg-surface p-3">
        <p className="text-xs font-semibold uppercase text-muted-fg">One thing to try</p>
        <p className="text-sm font-medium text-fg">{analysis.nextExperiment.title}</p>
        <p className="text-sm text-muted-fg">{analysis.nextExperiment.why}</p>
      </div>

      {analysis.suggestedContext.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-muted-fg">Optional: steer Today for a couple of weeks.</p>
          <ul className="space-y-1">
            {analysis.suggestedContext.map((s) => {
              const key = `${s.kind}:${s.text}`;
              return (
                <li key={key} className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge tone="accent">{s.kind}</Badge>
                  <span className="flex-1 text-fg">{s.text}</span>
                  <Button className="min-h-[40px] px-2 text-xs" variant="secondary" disabled={added.has(key) || !spaceId} onClick={() => add(s.kind, s.text)}>
                    {added.has(key) ? 'Added' : 'Add'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button className="min-h-[40px] px-3 text-xs" variant="secondary" onClick={() => onInsert(markdown)}>
          Insert into the note
        </Button>
        <Button className="min-h-[40px] px-3 text-xs" variant="ghost" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </div>
  );
}

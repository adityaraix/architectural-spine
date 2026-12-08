'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { useCompanion } from '@/lib/use-companion';
import { Button } from '@/components/ui/button';
import { ManualMode } from '@/components/ai/manual-mode';

type Companion = ReturnType<typeof useCompanion>;

/**
 * The companion conversation: what to ask, what was said, what went wrong. Used by the Ask page and the Ask panel.
 * It is honest about availability: when no AI service is connected it says so and offers the by-hand route, never a
 * send box that cannot work.
 */
export function Conversation({
  companion,
  connected,
  loadingStatus,
  starters,
  tools = [],
  frame = (message) => message,
  stickyForm = false,
  onNavigate,
}: {
  companion: Companion;
  connected: boolean;
  loadingStatus: boolean;
  starters: string[];
  tools?: Array<{ label: string; href: string }>;
  /** How a question is worded for the companion (it may carry what the page is about). */
  frame?: (message: string) => string;
  stickyForm?: boolean;
  /** Called when a link in an answer is followed, so a panel can close. */
  onNavigate?: () => void;
}) {
  const { turns, busy, pending, error, added, send, addManualReply, manualSend, addContext, clearError } = companion;
  const [draft, setDraft] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: 'end' });
  }, [turns, busy, pending]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft;
    if (await send(text, frame(text))) setDraft('');
  }

  const showManual = !loadingStatus && (!connected || error?.needsProvider);

  return (
    <div className="space-y-5">
      {!loadingStatus && !connected && (
        <div role="status" className="space-y-1.5 rounded-lg border border-border bg-surface p-4">
          <p className="text-sm font-medium text-fg">No AI service is connected</p>
          <p className="text-sm text-muted-fg">
            Ask needs one to answer. You can{' '}
            <Link href="/settings#ai" onClick={onNavigate} className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              connect a service
            </Link>{' '}
            (the offline demo needs no key), or use any chatbot by hand below.
          </p>
        </div>
      )}

      {tools.length > 0 && (
        <ul className="space-y-1.5">
          {tools.map((tool) => (
            <li key={tool.href}>
              <Link href={tool.href} onClick={onNavigate} className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                {tool.label} →
              </Link>
            </li>
          ))}
        </ul>
      )}

      {connected && turns.length === 0 && !pending && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-fg">Try asking</p>
          <ul className="flex flex-col gap-2">
            {starters.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  onClick={() => void send(question, frame(question))}
                  disabled={busy}
                  className="min-h-[44px] w-full rounded-md border border-border bg-surface px-3 py-2 text-left text-sm text-fg transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div role="log" aria-live="polite" aria-label="Conversation" className="space-y-4">
        {turns.map((turn, i) => (
          <div key={i} className={turn.role === 'user' ? 'flex justify-end' : ''}>
            <div className={`max-w-[88%] space-y-2 rounded-lg px-3 py-2 text-sm ${turn.role === 'user' ? 'bg-accent text-accent-fg' : 'border border-border bg-surface text-fg'}`}>
              {/* Plain text on purpose: a model's reply is never rendered as markup. */}
              <p className="whitespace-pre-wrap">{turn.content}</p>
              {turn.actions && turn.actions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {turn.actions.map((action, j) => {
                    const key = `${i}:${j}`;
                    return action.href ? (
                      <Link key={key} href={action.href} onClick={onNavigate} className="inline-flex min-h-[36px] items-center rounded-md bg-muted px-3 py-1.5 text-xs font-medium text-fg hover:bg-border">
                        {action.label}
                      </Link>
                    ) : (
                      <Button key={key} variant="secondary" className="min-h-[36px] px-3 py-1.5 text-xs" disabled={added.has(key)} onClick={() => addContext(action, key)}>
                        {added.has(key) ? 'Added to Today' : action.label}
                      </Button>
                    );
                  })}
                </div>
              )}
              {turn.provider && <p className="text-label text-muted-fg">{turn.provider}</p>}
            </div>
          </div>
        ))}
        {pending && (
          <div className="flex justify-end">
            <div className="max-w-[88%] rounded-lg bg-accent px-3 py-2 text-sm text-accent-fg">
              <p className="whitespace-pre-wrap">{pending}</p>
            </div>
          </div>
        )}
        {busy && <p className="text-sm text-muted-fg">Thinking…</p>}
      </div>
      <div ref={end} />

      {error && (
        <div role="alert" className="space-y-1 rounded-lg border border-danger/40 bg-surface p-4">
          <p className="text-sm text-danger">{error.message}</p>
          {error.needsProvider ? (
            <Link href="/settings#ai" onClick={onNavigate} className="inline-block text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              Set up an AI service (the offline demo needs no key) →
            </Link>
          ) : (
            <button type="button" onClick={clearError} className="text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              Dismiss
            </button>
          )}
        </div>
      )}

      {connected && (
        <form onSubmit={submit} className={`flex gap-2 rounded-lg border border-border bg-bg p-2 ${stickyForm ? 'sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4' : ''}`}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Your message"
            maxLength={900}
            placeholder="Ask about what to do next…"
            className="min-h-[44px] min-w-0 flex-1 rounded-md bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-fg/20"
          />
          <Button type="submit" disabled={busy || !draft.trim()} className="min-h-[44px]">
            Send
          </Button>
        </form>
      )}

      {showManual && (
        <div className="space-y-2">
          {!connected && (
            <>
              <label htmlFor="manual-question" className="block text-sm font-medium text-fg">
                Your question
              </label>
              <input
                id="manual-question"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={900}
                placeholder="Ask about what to do next…"
                className="min-h-[44px] w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
              />
            </>
          )}
          <ManualMode
            disabled={!draft.trim()}
            explanation="Type your question, copy the prompt into any chatbot, then paste its reply here."
            send={manualSend(frame(draft))}
            onResult={(result) => {
              addManualReply(draft.trim(), result);
              setDraft('');
            }}
          />
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { LlmProviderConfig } from '@/types/api';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';

const KIND: Record<LlmProviderConfig['kind'], string> = {
  mock: 'Demo',
  openai_compatible: 'OpenAI-style',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
};

/** The place to add your own API key: what is connected, and one clear button to add another. */
export function ApiKeysCard() {
  const [providers, setProviders] = useState<LlmProviderConfig[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .get<LlmProviderConfig[]>('/ai/providers')
      .then((rows) => !cancelled && setProviders(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const withKey = (providers ?? []).filter((p) => p.hasKey).length;

  return (
    <Card className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-1">
          <p className="eyebrow flex items-center gap-2">
            <Icon name="key" className="h-3.5 w-3.5" />
            API keys
          </p>
          <h3 className="text-lg font-semibold text-fg">Connect your AI</h3>
          <p className="max-w-md text-sm text-muted-fg">
            Paste a key from Gemini, Groq, OpenRouter, Anthropic, OpenAI or another service, or use a free local model. Keys are encrypted and never shown again. No key? Every AI feature also works by hand: copy the prompt into any chatbot and paste its reply back.
          </p>
        </div>
        <Link href="/settings/ai?add=1" className="inline-flex min-h-10 flex-shrink-0 self-start items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg transition hover:opacity-85">
          <Icon name="plus" className="h-4 w-4" />
          Add an API key
        </Link>
      </div>

      {failed ? (
        <p className="text-sm text-danger" role="alert">Could not load your AI services. Reload the page to try again.</p>
      ) : providers === null ? (
        <p className="text-sm text-muted-fg">Loading…</p>
      ) : providers.length === 0 ? (
        <p className="text-sm text-muted-fg">Nothing connected yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {providers.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">{p.label}</p>
                <p className="truncate font-mono text-label uppercase tracking-wider text-muted-fg">
                  {KIND[p.kind]} · {p.model}
                </p>
              </div>
              <span className="flex flex-shrink-0 items-center gap-2 font-mono text-label uppercase tracking-wider text-muted-fg">
                {p.hasKey ? `Key ${p.keyHint}` : 'No key'}
                <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${p.enabled ? 'bg-success' : 'bg-border'}`} />
                {p.enabled ? 'On' : 'Off'}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-fg">{providers && providers.length > 0 ? `${providers.length} connected${withKey ? `, ${withKey} with a key` : ''}` : ''}</span>
        <Link href="/settings/ai" className="inline-flex min-h-10 items-center text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
          Manage AI services →
        </Link>
      </div>
    </Card>
  );
}

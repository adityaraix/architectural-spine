'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import type { AiUsage, LlmProviderConfig, LlmProviderKind, ProviderTestResult } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProviderForm } from '@/components/ai/provider-form';
import { adviceFor } from '@/lib/ai-errors';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';

const KIND_LABEL: Record<LlmProviderKind, string> = {
  mock: 'demo',
  openai_compatible: 'OpenAI-compatible',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
};

export default function AiSettingsPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const [providers, setProviders] = useState<LlmProviderConfig[] | null>(null);
  const [keyStorage, setKeyStorage] = useState<'ready' | 'unavailable' | null>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, ProviderTestResult | 'testing'>>({});
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [list, status, use] = await Promise.all([
        api.get<LlmProviderConfig[]>('/ai/providers'),
        api.get<{ keyStorage: 'ready' | 'unavailable' }>('/ai/status'),
        api.get<AiUsage>('/ai/usage'),
      ]);
      setProviders(list);
      setKeyStorage(status.keyStorage);
      setUsage(use);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load AI settings.');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Settings links here with ?add=1 to land straight on the add form.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('add') === '1') setAdding(true);
  }, []);

  async function test(id: string) {
    setResults((r) => ({ ...r, [id]: 'testing' }));
    try {
      const result = await api.post<ProviderTestResult>(`/ai/providers/${id}/test`);
      setResults((r) => ({ ...r, [id]: result }));
    } catch (err) {
      setResults((r) => ({ ...r, [id]: { ok: false, reason: err instanceof ApiError ? err.message : 'Test failed', code: 'unknown', retryable: false, latencyMs: 0 } }));
    }
    refresh();
  }

  async function move(index: number, delta: -1 | 1) {
    if (!providers) return;
    const next = [...providers];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setProviders(next);
    try {
      await api.post('/ai/providers/reorder', { ids: next.map((p) => p.id) });
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not save the new order.', tone: 'error' });
    } finally {
      refresh();
    }
  }

  async function toggle(p: LlmProviderConfig) {
    try {
      await api.patch(`/ai/providers/${p.id}`, { enabled: !p.enabled });
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : `Could not ${p.enabled ? 'disable' : 'enable'} ${p.label}.`, tone: 'error' });
    }
    refresh();
  }

  async function remove(p: LlmProviderConfig) {
    if (!(await confirm({ title: `Remove "${p.label}"?`, message: 'Its saved key is deleted.', tone: 'danger', confirmLabel: 'Remove' }))) return;
    try {
      await api.delete(`/ai/providers/${p.id}`);
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : `Could not remove ${p.label}.`, tone: 'error' });
    }
    refresh();
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!providers) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <Link href="/settings#ai" className="inline-flex min-h-10 items-center text-sm text-muted-fg hover:text-fg">
        ← Settings
      </Link>
      <h1 className="text-title leading-none text-fg">AI services</h1>
      <p className="text-sm text-muted-fg">
        The AI only proposes and explains. Your concepts, notes and history live in this app, so you can switch
        provider at any time without losing anything. Providers are tried in the order below; if one fails, the next
        is used.
      </p>

      {keyStorage === 'unavailable' && (
        <Card className="space-y-1 border-warning/50">
          <p className="text-sm font-medium text-fg">API keys can&apos;t be saved right now</p>
          <p className="text-sm text-muted-fg">
            The server could not create its own encryption key file because its data folder is not writable. Make the folder
            writable and restart the backend, or set <code className="rounded bg-muted px-1">ENCRYPTION_KEY</code> yourself.
            Services that need no key (the offline demo, Ollama) work now.
          </p>
        </Card>
      )}

      {providers.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-fg">No AI service yet. Try the offline demo first, it needs nothing.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {providers.map((p, index) => {
            const result = results[p.id];
            return (
              <li key={p.id}>
                <Card className={`space-y-2 ${p.enabled ? '' : 'opacity-60'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-fg">
                        <span className="mr-2 text-xs text-muted-fg">#{index + 1}</span>
                        {p.label}
                      </p>
                      <p className="truncate text-sm text-muted-fg">
                        {p.model}
                        {p.baseUrl ? ` · ${p.baseUrl}` : ''}
                        {p.hasKey ? ` · key ${p.keyHint}` : ''}
                      </p>
                    </div>
                    <Badge>{KIND_LABEL[p.kind]}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" className="min-h-10" onClick={() => test(p.id)} disabled={result === 'testing'}>
                      {result === 'testing' ? 'Testing...' : 'Test'}
                    </Button>
                    <Button variant="ghost" className="min-h-10" onClick={() => { setEditingId(editingId === p.id ? null : p.id); setAdding(false); }}>
                      {editingId === p.id ? 'Close' : 'Edit'}
                    </Button>
                    <Button variant="ghost" className="min-h-10" onClick={() => toggle(p)}>
                      {p.enabled ? 'Disable' : 'Enable'}
                    </Button>
                    <span className="inline-flex flex-shrink-0">
                      <Button variant="ghost" className="min-h-10 min-w-10 px-2" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${p.label} up`}>
                        ↑
                      </Button>
                      <Button variant="ghost" className="min-h-10 min-w-10 px-2" onClick={() => move(index, 1)} disabled={index === providers.length - 1} aria-label={`Move ${p.label} down`}>
                        ↓
                      </Button>
                    </span>
                    <Button variant="ghost" className="ml-auto min-h-10 text-danger" onClick={() => remove(p)}>
                      Remove
                    </Button>
                  </div>

                  {result && result !== 'testing' && (
                    <div className={`text-sm ${result.ok ? 'text-success' : 'text-danger'}`} role="status">
                      {result.ok ? (
                        `Working (${result.model}, ${result.latencyMs} ms).`
                      ) : (
                        <>
                          <p>{result.reason}</p>
                          <p className="text-muted-fg">
                            {adviceFor(result.code)}
                            {result.retryable ? ' This looks temporary.' : ''}
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  {editingId === p.id && (
                    <ProviderForm
                      keyStorage={keyStorage}
                      existing={p}
                      onCancel={() => setEditingId(null)}
                      onSaved={() => { setEditingId(null); refresh(); }}
                    />
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {adding ? (
        <ProviderForm keyStorage={keyStorage} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); refresh(); }} />
      ) : (
        <Button onClick={() => { setAdding(true); setEditingId(null); }}>Add an AI service</Button>
      )}

      {usage && (
        <Card className="space-y-2">
          <h2 className="eyebrow">Usage, last {usage.windowDays} days</h2>
          <p className="text-sm text-fg">
            {usage.totals.runs} calls ({usage.totals.failed} failed) · {usage.totals.tokensIn.toLocaleString()} tokens in ·{' '}
            {usage.totals.tokensOut.toLocaleString()} tokens out
          </p>
          <p className="text-xs text-muted-fg">
            {usage.runsLastHour} of {usage.hourlyLimit} calls used this hour. Only counts are kept, never what was asked
            or answered.
          </p>
          {usage.byProvider.length > 0 && (
            <ul className="space-y-0.5 text-xs text-muted-fg">
              {usage.byProvider.map((row) => (
                <li key={row.provider}>
                  {KIND_LABEL[row.provider as LlmProviderKind] ?? row.provider}: {row.runs} calls, {(row.tokensIn + row.tokensOut).toLocaleString()} tokens
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}

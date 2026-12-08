'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { adviceFor } from '@/lib/ai-errors';
import { PRESETS } from '@/lib/ai-presets';
import type { LlmProviderConfig, ModelsResult, ProviderTestResult } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/confirm';

interface Props {
  keyStorage: 'ready' | 'unavailable' | null;
  /** Present when editing a saved provider; absent when adding. */
  existing?: LlmProviderConfig;
  onSaved: () => void;
  onCancel: () => void;
}

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);

export function ProviderForm({ keyStorage, existing, onSaved, onCancel }: Props) {
  const confirm = useConfirm();
  const editing = Boolean(existing);
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const preset = PRESETS.find((p) => p.id === presetId)!;

  const kind = existing?.kind ?? preset.kind;
  const needsKey = existing ? kind === 'anthropic' || kind === 'gemini' : preset.needsKey;

  const [label, setLabel] = useState(existing?.label ?? PRESETS[0].label);
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl ?? PRESETS[0].baseUrl ?? '');
  const [model, setModel] = useState(existing?.model ?? PRESETS[0].model);
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState<string[] | null>(null);
  const [modelsError, setModelsError] = useState<Extract<ModelsResult, { ok: false }> | null>(null);
  const [loadingModels, setLoadingModels] = useState(false);
  const [check, setCheck] = useState<ProviderTestResult | 'checking' | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const keyBlocked = keyStorage === 'unavailable' && needsKey && !existing?.hasKey;
  const hasUsableKey = apiKey.trim() !== '' || Boolean(existing?.hasKey);
  const isCustomUrl = kind === 'openai_compatible';
  const canQuery = kind === 'mock' || !needsKey || hasUsableKey;

  function choose(id: string) {
    const next = PRESETS.find((p) => p.id === id)!;
    setPresetId(id);
    setLabel(next.label.replace(/ \(.*\)$/, ''));
    setBaseUrl(next.baseUrl ?? '');
    setModel(next.model);
    setApiKey('');
    setModels(null);
    setModelsError(null);
    setCheck(null);
    setError(null);
  }

  const connection = () => ({
    kind,
    baseUrl: isCustomUrl && baseUrl.trim() ? baseUrl.trim() : undefined,
    apiKey: apiKey.trim() || undefined,
    providerId: existing?.id,
  });

  async function loadModels() {
    setLoadingModels(true);
    setModels(null);
    setModelsError(null);
    try {
      const result = await api.post<ModelsResult>('/ai/providers/models', connection());
      if (result.ok) {
        setModels(result.models);
        if (!model.trim() || !result.models.includes(model)) setModel(result.models[0]);
      } else {
        setModelsError(result);
      }
    } catch (err) {
      setModelsError({ ok: false, reason: errorText(err, 'Could not load models.'), code: 'unknown', retryable: false });
    } finally {
      setLoadingModels(false);
    }
  }

  async function runCheck() {
    setCheck('checking');
    try {
      setCheck(await api.post<ProviderTestResult>('/ai/providers/check', { ...connection(), model: model.trim() }));
    } catch (err) {
      setCheck({ ok: false, reason: errorText(err, 'The check failed.'), code: 'unknown', retryable: false, latencyMs: 0 });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (existing) {
        await api.patch(`/ai/providers/${existing.id}`, {
          label: label.trim(),
          model: model.trim(),
          ...(isCustomUrl ? { baseUrl: baseUrl.trim() || null } : {}),
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        });
      } else {
        await api.post('/ai/providers', {
          kind,
          label: label.trim(),
          baseUrl: isCustomUrl && baseUrl.trim() ? baseUrl.trim() : undefined,
          model: model.trim(),
          apiKey: apiKey.trim() || undefined,
        });
      }
      onSaved();
    } catch (err) {
      setError(errorText(err, 'Could not save this AI service.'));
    } finally {
      setSaving(false);
    }
  }

  async function removeKey() {
    if (!existing || !(await confirm({ title: 'Delete the saved key?', message: 'The key is removed from Waypoint. You can add it again later.', tone: 'danger', confirmLabel: 'Delete key' }))) return;
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/ai/providers/${existing.id}`, { clearKey: true });
      onSaved();
    } catch (err) {
      setError(errorText(err, 'Could not remove the key.'));
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-3">
        {!editing && (
          <div className="space-y-1.5">
            <label htmlFor="preset" className="block text-sm font-medium text-fg">
              Provider
            </label>
            <select
              id="preset"
              value={presetId}
              onChange={(e) => choose(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-fg">
              {preset.free && <span className="font-medium text-fg">{preset.free} </span>}
              {preset.privacy}
            </p>
            {preset.keyFrom && <p className="text-xs text-muted-fg">Get a key at {preset.keyFrom}.</p>}
          </div>
        )}

        <Input label="Name" value={label} onChange={(e) => setLabel(e.target.value)} required />
        {isCustomUrl && (
          <Input label="Base URL" type="url" value={baseUrl} onChange={(e) => { setBaseUrl(e.target.value); setModels(null); }} placeholder="https://…/v1" required />
        )}

        {kind !== 'mock' && (
          <Input
            label={needsKey ? 'API key' : 'API key (optional)'}
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => { setApiKey(e.target.value); setModels(null); }}
            required={needsKey && !existing?.hasKey}
            disabled={keyBlocked}
            placeholder={keyBlocked ? 'Keys cannot be saved right now (see the note above)' : existing?.hasKey ? `Saved (${existing.keyHint}). Type a new one to replace it` : ''}
          />
        )}
        {needsKey && !keyBlocked && (
          <p className="text-xs text-muted-fg">Stored encrypted on the server. It is never shown again, only its last four characters.</p>
        )}

        {kind !== 'mock' && (
          <div className="space-y-2">
            <Input label="Model" value={model} onChange={(e) => { setModel(e.target.value); setCheck(null); }} placeholder="Model name from the provider" required />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="secondary" onClick={loadModels} disabled={loadingModels || !canQuery || keyBlocked}>
                {loadingModels ? 'Loading...' : 'Load models'}
              </Button>
              {models && (
                <select
                  aria-label="Pick a model"
                  value={models.includes(model) ? model : ''}
                  onChange={(e) => { setModel(e.target.value); setCheck(null); }}
                  className="max-w-full rounded-md border border-border bg-surface px-2 py-2 text-sm text-fg"
                >
                  {!models.includes(model) && <option value="">Pick from {models.length} models…</option>}
                  {models.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {modelsError && (
              <p className="text-sm text-danger" role="alert">
                {modelsError.reason} <span className="text-muted-fg">{adviceFor(modelsError.code)}</span>
              </p>
            )}
          </div>
        )}

        {check && (
          <div role="status" className={`rounded-md border p-2 text-sm ${check !== 'checking' && check.ok ? 'border-success/50 text-success' : check === 'checking' ? 'border-border text-muted-fg' : 'border-danger/50 text-danger'}`}>
            {check === 'checking' && 'Checking...'}
            {check !== 'checking' && check.ok && `Works: ${check.model} answered in ${check.latencyMs} ms.`}
            {check !== 'checking' && !check.ok && (
              <>
                <p>{check.reason}</p>
                <p className="mt-1 text-muted-fg">{adviceFor(check.code)}{check.retryable ? ' This looks temporary.' : ''}</p>
                <p className="mt-1 text-xs text-muted-fg">You can still save it and fix it later.</p>
              </>
            )}
          </div>
        )}

        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={saving || keyBlocked || !label.trim()}>
            {saving ? 'Saving...' : editing ? 'Save changes' : 'Add AI service'}
          </Button>
          <Button type="button" variant="secondary" onClick={runCheck} disabled={check === 'checking' || !canQuery || keyBlocked || !model.trim()}>
            Check settings
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          {existing?.hasKey && !needsKey && (
            <Button type="button" variant="ghost" className="ml-auto text-danger" onClick={removeKey} disabled={saving}>
              Remove saved key
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

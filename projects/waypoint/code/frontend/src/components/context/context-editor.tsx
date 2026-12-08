'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { expiryLabel, KIND_HELP, KIND_LABEL } from '@/lib/context-labels';
import type { Concept, ContextItem, ContextKind, Project } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';

const KINDS: ContextKind[] = ['priority', 'focus', 'avoid', 'curious'];
const TONE: Record<ContextKind, 'accent' | 'neutral' | 'warning' | 'success'> = { priority: 'accent', focus: 'success', avoid: 'warning', curious: 'neutral' };

/**
 * What matters right now. Items expire on their own and never become part of
 * your map unless you choose to keep one (only "curious" items can).
 */
export function ContextEditor({ spaceId, showHistory = false }: { spaceId: string; showHistory?: boolean }) {
  const confirm = useConfirm();
  const [active, setActive] = useState<ContextItem[] | null>(null);
  const [history, setHistory] = useState<ContextItem[]>([]);
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [kind, setKind] = useState<ContextKind>('focus');
  const [text, setText] = useState('');
  const [ref, setRef] = useState('');
  const [expires, setExpires] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get<{ active: ContextItem[]; history: ContextItem[] }>(`/context?spaceId=${spaceId}&history=${showHistory}`);
      setActive(res.active);
      setHistory(res.history);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this.');
    }
  }, [spaceId, showHistory]);

  useEffect(() => {
    refresh();
    api.get<Concept[]>(`/concepts?spaceId=${spaceId}`, { keepMs: 30_000 }).then(setConcepts).catch(() => setConcepts([]));
    api.get<Project[]>(`/projects?spaceId=${spaceId}`).then(setProjects).catch(() => setProjects([]));
  }, [spaceId, refresh]);

  async function add(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const [refType, refId] = ref ? (ref.split(':') as ['concept' | 'project' | 'area', string]) : [undefined, undefined];
      await api.post('/context', {
        spaceId,
        kind,
        text: text.trim(),
        refType,
        refId,
        // the date input gives local midnight; end of that day is what people mean
        expiresAt: expires ? new Date(`${expires}T23:59:00`).toISOString() : undefined,
      });
      setText('');
      setRef('');
      setExpires('');
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add that.');
    } finally {
      setBusy(false);
    }
  }

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    }
  }

  const minDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={add} className="space-y-3">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Kind">
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={`min-h-10 rounded-md border px-3 py-1.5 text-sm ${kind === k ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg hover:text-fg'}`}
              >
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-fg">{KIND_HELP[kind]}</p>

          <Input
            label="What?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={kind === 'avoid' ? 'e.g. review, or long theory reading' : kind === 'priority' ? 'e.g. prepare a riff for Saturday' : 'e.g. rhythm'}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ctx-ref" className="block text-sm font-medium text-fg">
                About something in your map (optional)
              </label>
              <select id="ctx-ref" value={ref} onChange={(e) => setRef(e.target.value)} className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg">
                <option value="">Nothing in particular</option>
                {projects.length > 0 && (
                  <optgroup label="Projects">
                    {projects.map((p) => (
                      <option key={p.id} value={`project:${p.id}`}>
                        {p.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Concepts and areas">
                  {concepts.map((c) => (
                    <option key={c.id} value={`${c.kind === 'area' ? 'area' : 'concept'}:${c.id}`}>
                      {c.title}
                      {c.kind === 'area' ? ' (area)' : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <Input label={kind === 'priority' ? 'Until' : 'Until (optional)'} type="date" min={minDate} value={expires} onChange={(e) => setExpires(e.target.value)} />
          </div>

          <Button type="submit" className="min-h-10" disabled={busy || (!text.trim() && !ref)}>
            {busy ? 'Adding...' : 'Add'}
          </Button>
        </form>
      </Card>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}{' '}
          <button type="button" onClick={() => { setError(null); void refresh(); }} className="underline">
            Try again
          </button>
        </p>
      )}

      {active === null ? (
        <Skeleton className="h-24 w-full" />
      ) : active.length === 0 ? (
        <Card>
          <p className="text-sm text-muted-fg">Nothing set. Today uses your map, goals and recent work. Add something above to steer it for a while.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          <ul className="space-y-2">
            {active.map((item) => (
              <li key={item.id}>
                <Card className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Badge tone={TONE[item.kind]}>{KIND_LABEL[item.kind]}</Badge>
                  <span className="min-w-0 flex-1 text-sm text-fg">
                    {item.text}
                    {item.refTitle && item.refTitle !== item.text && <span className="text-muted-fg"> · {item.refTitle}</span>}
                  </span>
                  <span className="text-caption text-muted-fg">{expiryLabel(item)}</span>
                  {item.kind === 'curious' && !item.refId && (
                    <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm" onClick={() => run(() => api.post(`/context/${item.id}/convert-to-concept`))}>
                      Keep as a concept
                    </Button>
                  )}
                  <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm" onClick={() => run(() => api.delete(`/context/${item.id}`))} aria-label={`Clear ${item.text}`}>
                    Clear
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            className="min-h-10 text-sm"
            onClick={async () => {
              if (!(await confirm({ title: 'Clear everything?', message: 'Every focus, avoid, priority and curious item you have set for now is removed. Your map is not changed.', tone: 'danger', confirmLabel: 'Clear everything' }))) return;
              await run(() => api.post('/context/clear', { spaceId }));
            }}
          >
            Clear everything
          </Button>
        </div>
      )}

      {showHistory && history.length > 0 && (
        <div className="space-y-2">
          <h2 className="eyebrow">Recently ended</h2>
          <ul className="space-y-1">
            {history.map((item) => (
              <li key={item.id} className="text-sm text-muted-fg">
                {KIND_LABEL[item.kind]}: {item.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

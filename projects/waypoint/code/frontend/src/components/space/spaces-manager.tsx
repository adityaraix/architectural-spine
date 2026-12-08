'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { describeCounts, isEmptySpace, lossWarning } from '@/lib/space-summary';
import { useSpaces } from '@/lib/space-context';
import type { SpaceSummary } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';

/**
 * Every space you have made, with what is inside each, so a mistaken one is easy to spot and remove. Deleting is
 * permanent, so it shows exactly what would be lost and asks for the space's name.
 */
export function SpacesManager() {
  const router = useRouter();
  const toast = useToast();
  const { select, refresh } = useSpaces();
  const [rows, setRows] = useState<SpaceSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setRows(await api.get<SpaceSummary[]>('/spaces/summary'));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function open(row: SpaceSummary) {
    try {
      await select(row.id);
      router.push('/today');
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : `Could not open “${row.name}”. Try again.`, tone: 'error' });
    }
  }

  async function remove(event: FormEvent, row: SpaceSummary) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api.delete<{ defaultSpaceId: string | null }>(`/spaces/${row.id}`, { confirmName: typed });
      toast.show({ message: `Deleted “${row.name}”.` });
      setDeleting(null);
      setTyped('');
      await refresh();
      await load();
      if (!res.defaultSpaceId) router.push('/setup');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete this space.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4" id="spaces">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="eyebrow">Your spaces</h3>
        <button type="button" onClick={() => router.push('/setup?new=1')} className="inline-flex min-h-10 items-center text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
          New space
        </button>
      </div>

      {failed ? (
        <p className="text-sm text-danger" role="alert">
          Could not load your spaces.{' '}
          <button type="button" onClick={() => void load()} className="underline">
            Try again
          </button>
        </p>
      ) : rows === null ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Your spaces">
          {rows.map((row) => (
            <li key={row.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-fg">
                    {row.name}
                    {row.current && <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-micro uppercase tracking-wider text-muted-fg">Open now</span>}
                    {isEmptySpace(row.counts) && <span className="rounded-sm border border-border px-1.5 py-0.5 font-mono text-micro uppercase tracking-wider text-muted-fg">Empty</span>}
                  </p>
                  <p className="text-sm text-muted-fg">{describeCounts(row.counts)}</p>
                  <p className="font-mono text-label uppercase tracking-wider text-muted-fg">
                    {row.domainKey} · made {new Date(row.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!row.current && (
                    <Button variant="secondary" className="min-h-10 px-3 py-1 text-sm" onClick={() => void open(row)}>
                      Open
                    </Button>
                  )}
                  <Button variant="ghost" className="min-h-10 px-3 py-1 text-sm text-danger" aria-label={`Delete ${row.name}`} onClick={() => { setDeleting(deleting === row.id ? null : row.id); setTyped(''); setError(null); }}>
                    Delete…
                  </Button>
                </div>
              </div>

              {deleting === row.id && (
                <form onSubmit={(e) => void remove(e, row)} className="animate-rise-in space-y-3 rounded-md bg-muted p-3">
                  <p className="text-sm text-fg">
                    {lossWarning(row.counts)} Your other spaces are not touched.
                  </p>
                  <Input label={`Type "${row.name}" to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
                  {error && (
                    <p className="text-sm text-danger" role="alert">
                      {error}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" variant="danger" disabled={busy || typed.trim() !== row.name}>
                      {busy ? 'Deleting…' : 'Delete permanently'}
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setDeleting(null)} disabled={busy}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

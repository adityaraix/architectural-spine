'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { LinkProposal, LinkSuggestion } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ManualMode } from '@/components/ai/manual-mode';
import { ProposalDone } from '@/components/map/proposal-done';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function SuggestLinksPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [proposal, setProposal] = useState<LinkProposal | null>(null);
  const [rows, setRows] = useState<Array<LinkSuggestion & { keep: boolean }>>([]);
  const [applied, setApplied] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);

  async function find() {
    if (!space) return;
    setBusy(true);
    setError(null);
    try {
      const p = await api.post<LinkProposal>('/ai/propose/suggest-links', { spaceId: space.id });
      setProposal(p);
      setRows(p.payload.links.map((l) => ({ ...l, keep: true })));
    } catch (err) {
      if (err instanceof ApiError) setError({ message: err.message, needsProvider: err.code === 'no_provider' });
      else setError({ message: 'Something went wrong. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  const kept = useMemo(() => rows.filter((r) => r.keep), [rows]);
  const title = (alias: string) => proposal?.payload.refs[alias]?.title ?? alias;

  async function apply() {
    if (!proposal) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.post<{ linksCreated: number }>(`/ai/proposals/${proposal.id}/apply`, {
        links: kept.map(({ keep: _keep, ...link }) => link),
      });
      setApplied(res.linksCreated);
    } catch (err) {
      setError({ message: err instanceof ApiError ? err.message : 'Could not add these links.' });
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (proposal) await api.post(`/ai/proposals/${proposal.id}/reject`).catch(() => undefined);
    setProposal(null);
    setRows([]);
  }

  if (spaceLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <Link href="/map" className="text-sm text-muted-fg hover:text-fg">
        ← Map
      </Link>
      <h1 className="text-title leading-none text-fg">Suggest links</h1>

      {error && (
        <Card className="border-danger/40">
          <p className="text-sm text-danger">{error.message}</p>
          {error.needsProvider && (
            <Link href="/settings/ai" className="mt-1 inline-block text-sm font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              Set up an AI service (the offline demo needs no key) →
            </Link>
          )}
        </Card>
      )}

      {applied !== null && proposal ? (
        <ProposalDone proposalId={proposal.id} summary={`Added ${applied} ${applied === 1 ? 'link' : 'links'} to your map.`} />
      ) : proposal ? (
        <>
          <p className="text-sm text-muted-fg">
            Untick any you disagree with. “Builds on” means the second concept is worth understanding first. Nothing is
            added until you confirm.
          </p>
          <ul className="space-y-2">
            {rows.map((row, i) => (
              <li key={`${row.from}-${row.to}-${row.type}`}>
                <Card className={`space-y-1 ${row.keep ? '' : 'opacity-50'}`}>
                  <label className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={row.keep}
                      onChange={(e) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, keep: e.target.checked } : r)))}
                      className="mt-1 accent-accent"
                    />
                    <span className="text-sm text-fg">
                      <span className="font-medium">{title(row.from)}</span>{' '}
                      <span className="text-muted-fg">{row.type === 'builds_on' ? 'builds on' : 'is related to'}</span>{' '}
                      <span className="font-medium">{title(row.to)}</span>
                    </span>
                  </label>
                  {row.reason && <p className="pl-7 text-xs text-muted-fg">{row.reason}</p>}
                </Card>
              </li>
            ))}
          </ul>
          <div data-sticky-bar className="sticky bottom-16 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3 md:bottom-4">
            <p className="text-sm text-fg">
              {kept.length} of {rows.length} selected
            </p>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" onClick={discard} disabled={busy}>
                Discard
              </Button>
              <Button onClick={apply} disabled={busy || kept.length === 0}>
                {busy ? 'Adding...' : 'Add selected links'}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-fg">
            The AI looks at the concepts you already have and proposes connections you have not made yet, such as what
            builds on what. It skips anything you have linked and anything that would create a loop. You choose which to
            keep.
          </p>
          <Button onClick={find} disabled={busy || !space}>
            {busy ? 'Looking... this can take up to a minute' : 'Find missing links'}
          </Button>
          <ManualMode
            disabled={!space}
            send={(manual) => api.post('/ai/propose/suggest-links', { spaceId: space!.id, manual })}
            onResult={(result) => {
              const p = result as LinkProposal;
              setProposal(p);
              setRows(p.payload.links.map((l) => ({ ...l, keep: true })));
            }}
          />
        </>
      )}
    </div>
  );
}

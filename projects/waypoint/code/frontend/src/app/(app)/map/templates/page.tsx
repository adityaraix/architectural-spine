'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { ModuleAdvice, PackSummary, StarterMapProposal } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NodeReview, type ApplyResult } from '@/components/map/node-review';
import { ProposalDone } from '@/components/map/proposal-done';

/**
 * Start from a ready-made set of concepts for a domain. No AI involved: the
 * chosen modules become a proposal you review and edit like any other.
 */
export default function TemplatesPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [packs, setPacks] = useState<PackSummary[] | null>(null);
  const [packKey, setPackKey] = useState<string | null>(null);
  const [modules, setModules] = useState<string[]>([]);
  // If the person told us what they are after, which parts to start with, and why.
  const [advice, setAdvice] = useState<ModuleAdvice | null>(null);
  const [proposal, setProposal] = useState<StarterMapProposal | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<PackSummary[]>('/packs', { keepMs: 300_000 })
      .then((list) => {
        setPacks(list);
        // Arrives from setup with ?pack=<key>.
        const wanted = new URLSearchParams(window.location.search).get('pack');
        const match = list.find((p) => p.key === wanted);
        if (match) choose(match);
      })
      .catch(() => setError('Could not load the templates.'));
  }, []);

  function choose(pack: PackSummary) {
    setPackKey(pack.key);
    setModules(pack.modules.map((m) => m.key));
    setError(null);
  }

  const pack = useMemo(() => packs?.find((p) => p.key === packKey) ?? null, [packs, packKey]);

  const hasProfile = Boolean(space?.settings.profile);
  const spaceId = space?.id;
  useEffect(() => {
    setAdvice(null);
    if (!packKey || !spaceId || !hasProfile) return;
    let cancelled = false;
    api
      .get<ModuleAdvice>(`/packs/${packKey}/recommend?spaceId=${spaceId}`)
      .then((a) => {
        if (cancelled) return;
        setAdvice(a);
        setModules(a.recommended);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [packKey, spaceId, hasProfile]);

  const orderedModules = useMemo(() => {
    if (!pack) return [];
    if (!advice) return pack.modules;
    const rank = new Map(advice.order.map((k, i) => [k, i]));
    return [...pack.modules].sort((a, b) => (rank.get(a.key) ?? 99) - (rank.get(b.key) ?? 99));
  }, [pack, advice]);
  const total = pack ? pack.modules.filter((m) => modules.includes(m.key)).reduce((n, m) => n + m.concepts, 0) : 0;

  async function preview() {
    if (!space || !pack) return;
    setBusy(true);
    setError(null);
    try {
      setProposal(await api.post<StarterMapProposal>(`/packs/${pack.key}/propose`, { spaceId: space.id, moduleKeys: modules }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (proposal) await api.post(`/ai/proposals/${proposal.id}/reject`).catch(() => undefined);
    setProposal(null);
  }

  if (spaceLoading || !packs) return <p className="text-sm text-muted-fg">{error ?? 'Loading...'}</p>;

  return (
    <div className="space-y-6">
      <Link href="/map" className="text-sm text-muted-fg hover:text-fg">
        ← Map
      </Link>
      <h1 className="text-title leading-none text-fg">Start from a template</h1>

      {error && (
        <Card className="border-danger/40">
          <p className="text-sm text-danger">{error}</p>
        </Card>
      )}

      {result && proposal ? (
        <ProposalDone proposalId={proposal.id} summary={`Added ${result.conceptsCreated} concepts and ${result.linksCreated} links to your map.`} />
      ) : proposal ? (
        <NodeReview proposal={proposal} onApplied={setResult} onDiscard={discard} />
      ) : (
        <>
          <p className="text-sm text-muted-fg">
            Pick a domain and the parts of it you want. You can edit or remove anything before it is added, and
            anything you already have is skipped. Your own topic is not here?{' '}
            <Link href="/map/build" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
              Describe it and let the AI draft a map
            </Link>
            , or add concepts by hand.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            {packs.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => choose(p)}
                aria-pressed={packKey === p.key}
                className={`rounded-lg border p-4 text-left transition-colors ${packKey === p.key ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:border-accent'}`}
              >
                <p className="font-medium text-fg">{p.name}</p>
                <p className="mt-1 text-xs text-muted-fg">{p.description}</p>
              </button>
            ))}
          </div>

          {pack && (
            <Card className="space-y-3">
              <h2 className="eyebrow">Which parts of {pack.name.toLowerCase()}?</h2>
              {advice && (
                <p className="text-sm text-muted-fg">
                  Chosen for you from what you told us. Tick more if you like.{' '}
                  <button type="button" onClick={() => setModules(pack.modules.map((m) => m.key))} className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                    Select all
                  </button>
                </p>
              )}
              <ul className="space-y-2">
                {orderedModules.map((m) => (
                  <li key={m.key}>
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={modules.includes(m.key)}
                        onChange={(e) => setModules((cur) => (e.target.checked ? [...cur, m.key] : cur.filter((k) => k !== m.key)))}
                        className="mt-1 accent-accent"
                      />
                      <span className="text-sm">
                        <span className="text-fg">{m.name}</span>
                        <span className="text-muted-fg"> · {m.concepts} concepts</span>
                        <span className="block text-xs text-muted-fg">{m.description}</span>
                        {advice?.reasons[m.key] && <span className="block text-xs text-fg">{advice.reasons[m.key]}</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <Button onClick={preview} disabled={busy || modules.length === 0 || !space}>
                {busy ? 'Preparing...' : `Review ${total} concepts`}
              </Button>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

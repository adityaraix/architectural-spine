'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { ConceptDetail, StarterMapProposal } from '@/types/api';
import { ManualMode } from '@/components/ai/manual-mode';
import { NodeReview, type ApplyResult } from '@/components/map/node-review';
import { ProposalDone } from '@/components/map/proposal-done';
import { Button } from '@/components/ui/button';

/**
 * Break this topic into smaller ones. The AI proposes things to learn first and things that build on it;
 * you review and edit them, and nothing is added until you say so. It can be undone.
 */
export function ConceptExpand({ concept, onChanged }: { concept: ConceptDetail; onChanged: () => void }) {
  const [proposal, setProposal] = useState<StarterMapProposal | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needsProvider?: boolean } | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setProposal(await api.post<StarterMapProposal>('/ai/propose/expand', { conceptId: concept.id }));
    } catch (err) {
      setError(err instanceof ApiError ? { message: err.message, needsProvider: err.code === 'no_provider' } : { message: 'Something went wrong. Try again.' });
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (proposal) await api.post(`/ai/proposals/${proposal.id}/reject`).catch(() => undefined);
    setProposal(null);
  }

  if (result && proposal) {
    return (
      <ProposalDone
        proposalId={proposal.id}
        summary={`Added ${result.conceptsCreated} topics and ${result.linksCreated} connections.`}
        onUndone={onChanged}
      />
    );
  }

  if (proposal) {
    return (
      <NodeReview
        proposal={proposal}
        onApplied={(r) => {
          setResult(r);
          onChanged();
        }}
        onDiscard={discard}
      />
    );
  }

  return (
    <section aria-labelledby="expand-heading" className="space-y-3 rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="expand-heading" className="eyebrow">
            Break this topic down
          </h2>
          <p className="max-w-md text-sm text-muted-fg">Suggests smaller topics: what to understand first, and what builds on {concept.title}. You review and edit them before anything is added.</p>
        </div>
        <Button variant="secondary" onClick={start} disabled={busy}>
          {busy ? 'Working…' : 'Suggest topics'}
        </Button>
      </div>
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
      {error?.needsProvider && <ManualMode send={(manual) => api.post('/ai/propose/expand', { conceptId: concept.id, manual })} onResult={(r) => setProposal(r as StarterMapProposal)} />}
    </section>
  );
}

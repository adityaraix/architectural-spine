'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** Shown after a proposal is applied: what happened, where to go next, and a way back. */
export function ProposalDone({ proposalId, summary, onUndone }: { proposalId: string; summary: string; onUndone?: () => void }) {
  const [undone, setUndone] = useState<{ removed: number; kept: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function undo() {
    setBusy(true);
    setError(null);
    try {
      setUndone(await api.post(`/ai/proposals/${proposalId}/undo`));
      onUndone?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not undo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3">
      {undone ? (
        <p className="text-sm text-fg">
          Undone. Removed {undone.removed}
          {undone.kept > 0 && `, kept ${undone.kept} you have since used`}.
        </p>
      ) : (
        <>
          <p className="text-fg">{summary}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/today" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg hover:opacity-90">
              See what to do today
            </Link>
            <Link href="/map" className="rounded-md bg-muted px-4 py-2 text-sm font-medium text-fg hover:bg-border">
              Open the map
            </Link>
            <Button variant="ghost" onClick={undo} disabled={busy}>
              Undo
            </Button>
          </div>
        </>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </Card>
  );
}

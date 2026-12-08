'use client';

import { useState } from 'react';
import { api } from '@/lib/api-client';
import type { StatusSuggestion } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/**
 * Proposed label changes ("mark Triads as practicing?"). Labels are the
 * user's own and never a measurement -- nothing here is applied unless they
 * press Update, and "Not now" keeps it quiet for a while.
 */
export function StatusSuggestions({ suggestions, onChanged }: { suggestions: StatusSuggestion[]; onChanged: () => void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function act(suggestion: StatusSuggestion, accept: boolean) {
    setBusyId(suggestion.conceptId);
    setFailed(false);
    try {
      if (accept) await api.patch(`/concepts/${suggestion.conceptId}`, { status: suggestion.to });
      else await api.post(`/concepts/${suggestion.conceptId}/dismiss-status-nudge`);
      onChanged();
    } catch {
      setFailed(true);
    } finally {
      setBusyId(null);
    }
  }

  if (suggestions.length === 0) return null;

  return (
    <Card className="space-y-3">
      <h2 className="eyebrow">Update your map?</h2>
      <ul className="space-y-3">
        {suggestions.map((s) => (
          <li key={s.conceptId} className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm text-fg">
                Mark <span className="font-medium">{s.title}</span> as {s.to}?
              </p>
              <p className="text-xs text-muted-fg">{s.reason}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => act(s, true)} disabled={busyId === s.conceptId}>
                Update
              </Button>
              <Button variant="ghost" onClick={() => act(s, false)} disabled={busyId === s.conceptId}>
                Not now
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {failed && <p className="text-sm text-danger">Could not save that. Try again.</p>}
    </Card>
  );
}

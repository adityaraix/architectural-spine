'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { AiUsage } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** A short summary of AI use. Only counts are kept. The same numbers sit under Manage AI services. */
export function AiUsageCard() {
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setUsage(await api.get<AiUsage>('/ai/usage'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load AI usage.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card className="space-y-2">
      <h3 className="eyebrow">Usage{usage ? `, last ${usage.windowDays} days` : ''}</h3>
      {error ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-danger" role="alert">{error}</p>
          <Button variant="secondary" className="min-h-10" onClick={() => void load()}>Try again</Button>
        </div>
      ) : !usage ? (
        <p className="text-sm text-muted-fg">Loading…</p>
      ) : (
        <>
          <p className="text-sm text-fg">
            {usage.totals.runs} calls ({usage.totals.failed} failed) · {usage.totals.tokensIn.toLocaleString()} tokens in · {usage.totals.tokensOut.toLocaleString()} tokens out
          </p>
          <p className="text-caption text-muted-fg">
            {usage.runsLastHour} of {usage.hourlyLimit} calls used this hour. Only counts are kept, never what was asked or answered.
          </p>
        </>
      )}
    </Card>
  );
}

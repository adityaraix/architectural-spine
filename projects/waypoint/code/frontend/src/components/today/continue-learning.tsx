'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { describeProgress, type TopicProgress } from '@/lib/home';
import { describeCounts } from '@/lib/space-summary';
import { useSpaces } from '@/lib/space-context';
import { Skeleton } from '@/components/ui/skeleton';
import type { SpaceSummary } from '@/types/api';

const SEGMENTS: Array<{ key: keyof Pick<TopicProgress, 'comfortable' | 'practicing' | 'exploring' | 'fresh'>; label: string; className: string }> = [
  { key: 'comfortable', label: 'comfortable', className: 'bg-fg' },
  { key: 'practicing', label: 'practising', className: 'bg-fg/60' },
  { key: 'exploring', label: 'exploring', className: 'bg-fg/30' },
  { key: 'fresh', label: 'not started', className: 'bg-muted' },
];

/** Where each topic stands, as one bar. The label is the person's own; nothing here is a score. */
function ProgressBar({ progress }: { progress: TopicProgress }) {
  if (progress.total === 0) return null;
  const summary = SEGMENTS.filter((s) => progress[s.key] > 0)
    .map((s) => `${progress[s.key]} ${s.label}`)
    .join(', ');
  return (
    <div role="img" aria-label={`Topics: ${summary}`} className="flex h-1.5 overflow-hidden rounded-full bg-muted">
      {SEGMENTS.map((s) => (progress[s.key] > 0 ? <span key={s.key} className={`h-full ${s.className}`} style={{ width: `${(progress[s.key] / progress.total) * 100}%` }} /> : null))}
    </div>
  );
}

/** Your spaces, current first, with how far along the current one is. Opening one switches to it and goes to its topics. */
export function ContinueLearning({ spaceId, progress }: { spaceId: string; progress: TopicProgress | null }) {
  const router = useRouter();
  const { select } = useSpaces();
  const [summaries, setSummaries] = useState<SpaceSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api
      .get<SpaceSummary[]>('/spaces/summary')
      .then(setSummaries)
      .catch(() => setFailed(true));
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- the list belongs to the account, not to the current space
  useEffect(load, [load, spaceId]);

  if (failed) {
    return (
      <p className="text-sm text-muted-fg">
        Could not load your spaces.{' '}
        <button type="button" onClick={load} className="font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
          Try again
        </button>
      </p>
    );
  }
  if (!summaries) return <Skeleton className="h-28 w-full" />;

  const ordered = [...summaries].sort((a, b) => Number(b.id === spaceId) - Number(a.id === spaceId)).slice(0, 4);

  async function open(id: string) {
    if (id !== spaceId) await select(id);
    router.push('/map');
  }

  return (
    <section aria-labelledby="continue-heading" className="space-y-3">
      <h2 id="continue-heading" className="eyebrow">
        Continue learning
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {ordered.map((s) => {
          const current = s.id === spaceId;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => open(s.id)}
                className="flex min-h-[44px] w-full flex-col gap-3 rounded-lg border border-border bg-surface p-4 text-left transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-medium text-fg">{s.name}</span>
                  {current && <span className="flex-shrink-0 font-mono text-micro uppercase tracking-wider text-muted-fg">Open now</span>}
                </span>
                {current && progress ? (
                  <>
                    <ProgressBar progress={progress} />
                    <span className="text-sm text-muted-fg">{describeProgress(progress)}</span>
                  </>
                ) : (
                  <span className="text-sm text-muted-fg">{describeCounts(s.counts)}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

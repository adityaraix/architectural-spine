'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Digest } from '@/types/api';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { ProgressPanel } from '@/components/progress/progress-panel';
import { CoachCard } from '@/components/today/coach-card';

function formatDay(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function WeekPage() {
  const router = useRouter();
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [digest, setDigest] = useState<Digest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!space) return;
    setError(null);
    try {
      setDigest(await api.get<Digest>(`/digest?spaceId=${space.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your week.');
    }
  }, [space]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (spaceLoading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!digest) return <PageSkeleton />;

  const maxKind = Math.max(...digest.byKind.map((k) => k.minutes), 1);
  const hasSessions = digest.totals.sessions > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title leading-none text-fg">This week</h1>
        <p className="mt-1 text-sm text-muted-fg">
          {formatDay(digest.from)} to {formatDay(digest.to)}
        </p>
      </div>

      {digest.highlights.length > 0 ? (
        <Card className="space-y-2">
          {digest.highlights.map((line) => (
            <p key={line} className="text-fg">
              {line}
            </p>
          ))}
        </Card>
      ) : (
        !hasSessions && (
          <Card className="space-y-1">
            <p className="font-medium text-fg">Nothing logged this week yet.</p>
            <p className="text-sm text-muted-fg">Do one thing from Today and it shows up here.</p>
          </Card>
        )
      )}

      {hasSessions && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Sessions', digest.totals.sessions],
            ['Minutes', digest.totals.minutes],
            ['Days', digest.totals.activeDays],
            ['Made', digest.totals.creations],
          ].map(([label, value]) => (
            <Card key={label}>
              <p className="text-2xl font-semibold tabular-nums text-fg">{value}</p>
              <p className="text-xs text-muted-fg">{label}</p>
            </Card>
          ))}
        </div>
      )}

      {space && <CoachCard spaceId={space.id} onTry={(intent) => router.push(`/today?intent=${intent}`)} />}

      {hasSessions && (
        <>
          <Card className="space-y-2">
            <h2 className="eyebrow">Where the time went</h2>
            <ul className="space-y-2">
              {digest.byKind.map((k) => (
                <li key={k.kind} className="flex items-center gap-3 text-sm">
                  <span className="w-24 capitalize text-muted-fg">{k.kind}</span>
                  <span className="h-2 flex-1 rounded bg-muted">
                    <span className="block h-2 rounded bg-accent" style={{ width: `${(k.minutes / maxKind) * 100}%` }} />
                  </span>
                  <span className="w-16 text-right tabular-nums text-fg">{k.minutes} min</span>
                </li>
              ))}
            </ul>
          </Card>

          {digest.topConcepts.length > 0 && (
            <Card className="space-y-2">
              <h2 className="eyebrow">What you worked on</h2>
              <ul className="space-y-1">
                {digest.topConcepts.map((c) => (
                  <li key={c.id} className="flex justify-between gap-4 text-sm">
                    <Link href={`/map/${c.id}`} className="text-fg hover:underline">
                      {c.title}
                    </Link>
                    <span className="flex-shrink-0 text-muted-fg">
                      {c.sessions} {c.sessions === 1 ? 'session' : 'sessions'} · {c.minutes} min
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {space && <ProgressPanel spaceId={space.id} showKinds={false} />}

      <Card className="space-y-3">
        <p className="text-sm text-fg">Take a few minutes to write down what you noticed, or set what matters next week.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
          <Link href="/reflect" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Reflect →
          </Link>
          <Link href="/settings/context" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            What matters now →
          </Link>
          <Link href="/history" className="text-muted-fg hover:text-fg">
            See and fix every session →
          </Link>
        </div>
      </Card>
    </div>
  );
}

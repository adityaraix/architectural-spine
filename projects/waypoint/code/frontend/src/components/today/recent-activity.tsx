'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { describeSession, relativeDay } from '@/lib/home';
import type { PracticeSession } from '@/types/api';

/** The last few things you did, in plain words. The full, editable log is History. */
export function RecentActivity({ spaceId, refreshKey }: { spaceId: string; refreshKey?: unknown }) {
  const [sessions, setSessions] = useState<PracticeSession[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api
      .get<PracticeSession[]>(`/sessions?spaceId=${spaceId}&limit=5`)
      .then(setSessions)
      .catch(() => setFailed(true));
  }, [spaceId]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey re-reads after the person logs something
  useEffect(load, [load, refreshKey]);

  if (failed) {
    return (
      <p className="text-sm text-muted-fg">
        Could not load recent activity.{' '}
        <button type="button" onClick={load} className="font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
          Try again
        </button>
      </p>
    );
  }
  if (!sessions || sessions.length === 0) return null;

  return (
    <section aria-labelledby="recent-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="recent-heading" className="eyebrow">
          Recent activity
        </h2>
        <Link href="/history" className="text-sm text-muted-fg hover:text-fg">
          See all →
        </Link>
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {sessions.map((session) => {
          const line = describeSession(session);
          return (
            <li key={session.id} className="flex items-baseline justify-between gap-4 px-4 py-3">
              <p className="min-w-0 text-sm text-fg">
                <span className="text-muted-fg">{line.verb}</span> <span className="font-medium">{line.subject}</span>
              </p>
              <p className="flex-shrink-0 text-right font-mono text-label uppercase tracking-wider text-muted-fg">
                {line.minutes} min · {relativeDay(session.occurredAt)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

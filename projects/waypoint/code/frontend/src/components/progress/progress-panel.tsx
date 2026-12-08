'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { buildGrid, kindBreakdown, nextMilestone, type ActivityRow } from '@/lib/activity-grid';
import { localDate } from '@/lib/streak';
import { Skeleton } from '@/components/ui/skeleton';
import { ActivityGridView } from './activity-grid-view';

const KIND_LABEL: Record<string, string> = {
  learn: 'Learning',
  review: 'Reviewing',
  practice: 'Practising',
  explore: 'Exploring',
  create: 'Creating',
  analyze: 'Analysing',
  experiment: 'Experimenting',
  apply: 'Applying',
};

const WEEKS = 26;
const COMPACT_WEEKS = 16;

/**
 * Everything you have logged, in one picture: the activity grid, your streak and the next milestone, and what you
 * spent the last month on. Built only from your own sessions; nothing here is estimated or scored.
 */
export function ProgressPanel({ spaceId, refreshKey, compact = false, showKinds = true }: { spaceId: string; refreshKey?: unknown; compact?: boolean; showKinds?: boolean }) {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const weeks = compact ? COMPACT_WEEKS : WEEKS;

  useEffect(() => {
    let cancelled = false;
    api
      .get<ActivityRow[]>(`/sessions/activity?spaceId=${spaceId}&days=${weeks * 7}`)
      .then((r) => !cancelled && setRows(r))
      .catch(() => !cancelled && setRows([]));
    return () => {
      cancelled = true;
    };
  }, [spaceId, refreshKey, weeks]);

  const grid = useMemo(() => buildGrid(rows ?? [], new Date(), weeks), [rows, weeks]);
  const recent = useMemo(() => kindBreakdown((rows ?? []).filter((r) => Date.now() - new Date(r.occurredAt).getTime() <= 30 * 86_400_000)), [rows]);
  const milestone = nextMilestone(grid.currentStreak);

  if (rows === null) return <Skeleton className="h-40 w-full" />;

  const empty = rows.length === 0;
  const topMinutes = recent[0]?.minutes ?? 1;

  return (
    <section aria-labelledby="progress-heading" className="space-y-5 rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="progress-heading" className="eyebrow">
            Your progress
          </h2>
          <p className="mt-1 text-sm text-muted-fg">{empty ? 'Log your first session and this fills in.' : 'Every session you log lights up a day.'}</p>
        </div>
        {!compact && (
          <dl className="flex gap-6">
            <Stat label="Streak" value={`${grid.currentStreak}`} unit={grid.currentStreak === 1 ? 'day' : 'days'} />
            <Stat label="Best" value={`${grid.longestStreak}`} unit="days" />
            <Stat label="Total" value={`${Math.round(grid.totalMinutes / 60)}`} unit="hours" />
          </dl>
        )}
      </div>

      <ActivityGridView grid={grid} todayKey={localDate(new Date())} />

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between text-xs text-muted-fg">
          <span>
            {milestone.reached ? `${milestone.reached}-day milestone reached. ` : ''}
            Next: {milestone.next} days
          </span>
          <span className="font-mono">
            {grid.currentStreak}/{milestone.next}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={milestone.next} aria-valuenow={grid.currentStreak} aria-label="Progress to the next streak milestone">
          <div className="h-full rounded-full bg-fg transition-[width] duration-700 ease-out" style={{ width: `${Math.max(2, milestone.progress * 100)}%` }} />
        </div>
      </div>

      {!compact && showKinds && recent.length > 0 && (
        <div className="space-y-2">
          <h3 className="eyebrow">Last 30 days</h3>
          <ul className="space-y-1.5">
            {recent.map((k) => (
              <li key={k.kind} className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 text-sm">
                <span className="text-fg">{KIND_LABEL[k.kind] ?? k.kind}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-fg/70 transition-[width] duration-700 ease-out" style={{ width: `${(k.minutes / topMinutes) * 100}%` }} />
                </span>
                <span className="font-mono text-xs text-muted-fg">{k.minutes} min</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-0.5 text-fg">
        <span className="font-display text-2xl font-bold leading-none">{value}</span> <span className="text-xs text-muted-fg">{unit}</span>
      </dd>
    </div>
  );
}

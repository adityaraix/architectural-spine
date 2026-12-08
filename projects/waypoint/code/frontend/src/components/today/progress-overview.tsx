'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { buildGrid, nextMilestone, type ActivityRow } from '@/lib/activity-grid';
import { localDate, weekActivity } from '@/lib/streak';
import { ActivityGridView } from '@/components/progress/activity-grid-view';
import { Skeleton } from '@/components/ui/skeleton';

const WEEKS = 16;

/**
 * Your consistency in one card: the last seven days, your streak, minutes this week, topics explored and the activity
 * grid. One request feeds all of it (this used to be two cards fetching the same data). Built only from sessions you logged.
 */
export function ProgressOverview({ spaceId, refreshKey, topicsExplored }: { spaceId: string; refreshKey?: unknown; topicsExplored?: number }) {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api
      .get<ActivityRow[]>(`/sessions/activity?spaceId=${spaceId}&days=${WEEKS * 7}`)
      .then(setRows)
      .catch(() => setFailed(true));
  }, [spaceId]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey re-reads after the person logs something
  useEffect(load, [load, refreshKey]);

  const week = useMemo(() => weekActivity(rows ?? []), [rows]);
  const grid = useMemo(() => buildGrid(rows ?? [], new Date(), WEEKS), [rows]);
  const milestone = nextMilestone(grid.currentStreak);

  if (failed) {
    return (
      <section className="rounded-lg border border-border bg-surface p-5">
        <p className="text-sm text-muted-fg">
          Could not load your progress.{' '}
          <button type="button" onClick={load} className="font-medium text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
            Try again
          </button>
        </p>
      </section>
    );
  }
  if (!rows) return <Skeleton className="h-64 w-full" />;

  return (
    <section aria-labelledby="progress-heading" className="space-y-5 rounded-lg border border-border bg-surface p-5">
      <div className="space-y-1">
        <h2 id="progress-heading" className="eyebrow">
          Your progress
        </h2>
        <p className="text-sm text-muted-fg">{rows.length === 0 ? 'Log your first session and this fills in.' : 'Every session you log lights up a day.'}</p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <ul className="flex items-end gap-3" aria-label="Your last seven days">
          {week.days.map((day) => (
            <li key={day.date} className="flex flex-col items-center gap-2" title={day.date}>
              <span className={`block h-3.5 w-3.5 rounded-full border transition-colors ${day.active ? 'border-fg bg-fg' : 'border-border bg-transparent'} ${day.isToday ? 'ring-2 ring-signal ring-offset-2 ring-offset-surface' : ''}`} />
              <span className={`font-mono text-micro uppercase ${day.isToday ? 'font-semibold text-fg' : 'text-muted-fg'}`}>{day.letter}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-end gap-3">
          <p className="font-display text-[56px] font-bold leading-[0.75] text-fg" aria-hidden>
            {week.streak}
          </p>
          <div className="pb-0.5">
            <p className="text-sm font-medium text-fg">{week.streak > 0 ? `${week.streak}-day streak` : 'No streak yet'}</p>
            <p className="font-mono text-label uppercase tracking-wider text-muted-fg">
              {week.minutesThisWeek} min this week{typeof topicsExplored === 'number' ? ` · ${topicsExplored} explored` : ''}
            </p>
          </div>
        </div>
      </div>

      <ActivityGridView grid={grid} todayKey={localDate(new Date())} />

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between text-xs text-muted-fg">
          <span>
            {milestone.reached ? `${milestone.reached}-day milestone reached. ` : ''}Next: {milestone.next} days
          </span>
          <span className="font-mono">
            {grid.currentStreak}/{milestone.next}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={milestone.next} aria-valuenow={grid.currentStreak} aria-label="Progress to the next streak milestone">
          <div className="h-full rounded-full bg-fg transition-[width] duration-700 ease-out" style={{ width: `${Math.max(2, milestone.progress * 100)}%` }} />
        </div>
      </div>
    </section>
  );
}

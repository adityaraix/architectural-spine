'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Goal } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { GOAL_STATUS_LABEL, groupGoals } from '@/components/learn/labels';

function GoalRow({ goal }: { goal: Goal }) {
  return (
    <li>
      <Link href={`/goals/${goal.id}`} className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
        <Card className="flex items-center justify-between gap-3 transition-colors hover:border-accent">
          <div className="min-w-0">
            <p className="font-medium text-fg">{goal.title}</p>
            {goal.why && <p className="truncate text-sm text-muted-fg">{goal.why}</p>}
            {goal._count && (
              <p className="text-xs text-muted-fg">
                {goal._count.goalConcepts} topics · {goal._count.goalProjects} projects · {goal._count.resourceGoals} resources
              </p>
            )}
          </div>
          <Badge tone={goal.status === 'active' ? 'accent' : 'neutral'}>{GOAL_STATUS_LABEL[goal.status]}</Badge>
        </Card>
      </Link>
    </li>
  );
}

export default function GoalsPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [why, setWhy] = useState('');
  const [creating, setCreating] = useState(false);

  const refresh = useCallback(async () => {
    if (!space) return;
    setError(null);
    try {
      setGoals(await api.get<Goal[]>(`/goals?spaceId=${space.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your goals.');
    }
  }, [space]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!space || !title.trim() || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      await api.post('/goals', { spaceId: space.id, title: title.trim(), why: why.trim() || undefined });
      setTitle('');
      setWhy('');
      await refresh();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Could not create the goal. Your words are still here; try again.');
    } finally {
      setCreating(false);
    }
  }

  const groups = useMemo(() => groupGoals(goals ?? []), [goals]);

  if (spaceLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <h1 className="text-title leading-none text-fg">Goals</h1>
      <p className="text-sm text-muted-fg">
        A goal is something you want, not a course to finish. Attach the topics and projects that serve it and
        Today will lean toward them while it is active.
      </p>

      <Card>
        <form onSubmit={handleCreate} className="space-y-3">
          <Input label="What do you want to do?" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Write my first song" />
          <Input label="Why? (optional)" value={why} onChange={(e) => setWhy(e.target.value)} />
          {createError && (
            <p className="text-sm text-danger" role="alert">
              {createError}
            </p>
          )}
          <Button type="submit" className="min-h-[44px]" disabled={creating || !title.trim()}>
            {creating ? 'Adding...' : 'Add goal'}
          </Button>
        </form>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : goals === null ? (
        <Skeleton className="h-24 w-full" />
      ) : goals.length === 0 ? (
        <EmptyState icon="goal" title="No goals yet" hint="A goal is something you want to do, like “play my first song”. One is enough to start. Add it in the box above." />
      ) : (
        <div className="space-y-6">
          {groups.active.length > 0 ? (
            <section className="space-y-2" aria-labelledby="active-goals">
              <h2 id="active-goals" className="eyebrow">
                Active
              </h2>
              <ul className="space-y-2">
                {groups.active.map((g) => (
                  <GoalRow key={g.id} goal={g} />
                ))}
              </ul>
            </section>
          ) : (
            <p className="text-sm text-muted-fg">No active goals. Today is not leaning toward any goal right now.</p>
          )}
          {(['paused', 'archived'] as const).map(
            (status) =>
              groups[status].length > 0 && (
                <details key={status} className="group space-y-2">
                  <summary className="flex min-h-[40px] cursor-pointer items-center text-sm font-medium text-fg focus-visible:outline focus-visible:outline-2">
                    {GOAL_STATUS_LABEL[status]} ({groups[status].length})
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {groups[status].map((g) => (
                      <GoalRow key={g.id} goal={g} />
                    ))}
                  </ul>
                </details>
              ),
          )}
        </div>
      )}
    </div>
  );
}

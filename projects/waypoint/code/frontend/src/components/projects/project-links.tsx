'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { resourceKindLabel } from '@/lib/create-labels';
import type { GoalDetail, Goal, Resource } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

const LIMIT = 10;

/**
 * Resources and goals linked to this project. They are extras: if either request fails the section says so quietly
 * and offers a retry, and the rest of the project is unaffected.
 */
export function ProjectLinks({ projectId, spaceId }: { projectId: string; spaceId: string }) {
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const [r, g] = await Promise.allSettled([
      api.get<Resource[]>(`/resources?spaceId=${spaceId}&projectId=${projectId}&limit=${LIMIT}`),
      (async () => {
        const list = await api.get<Goal[]>(`/goals?spaceId=${spaceId}`);
        const details = await Promise.allSettled(list.slice(0, LIMIT).map((goal) => api.get<GoalDetail>(`/goals/${goal.id}`)));
        return details.flatMap((d) => (d.status === 'fulfilled' && d.value.goalProjects.some((gp) => gp.projectId === projectId) ? [d.value] : []));
      })(),
    ]);
    setResources(r.status === 'fulfilled' ? r.value.slice(0, LIMIT) : []);
    setGoals(g.status === 'fulfilled' ? g.value : []);
    setFailed(r.status === 'rejected' || g.status === 'rejected');
  }, [projectId, spaceId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section aria-labelledby="project-links" className="space-y-3">
      <h2 id="project-links" className="eyebrow">
        Goals and resources
      </h2>
      <Card className="space-y-4">
        <div>
          <h3 className="text-small font-medium text-fg">Goals this serves</h3>
          {goals === null ? (
            <p className="text-sm text-muted-fg">Loading…</p>
          ) : goals.length === 0 ? (
            <p className="text-sm text-muted-fg">Not linked to a goal.</p>
          ) : (
            <ul>
              {goals.map((g) => (
                <li key={g.id}>
                  <Link href="/goals" className="inline-flex min-h-[44px] items-center break-words text-sm text-fg underline underline-offset-2">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="text-small font-medium text-fg">Resources</h3>
          {resources === null ? (
            <p className="text-sm text-muted-fg">Loading…</p>
          ) : resources.length === 0 ? (
            <p className="text-sm text-muted-fg">No resources linked.</p>
          ) : (
            <ul>
              {resources.map((r) => (
                <li key={r.id} className="flex min-h-[44px] flex-wrap items-center gap-2 text-sm">
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noreferrer noopener" className="break-words text-fg underline underline-offset-2">
                      {r.title}
                    </a>
                  ) : (
                    <span className="break-words text-fg">{r.title}</span>
                  )}
                  <Badge>{resourceKindLabel(r.kind)}</Badge>
                </li>
              ))}
            </ul>
          )}
          <Link href="/resources" className="inline-flex min-h-[44px] items-center text-sm text-fg underline underline-offset-2">
            All resources
          </Link>
        </div>
        {failed && (
          <p className="text-sm text-muted-fg" role="status">
            Some links could not be loaded.{' '}
            <button type="button" onClick={load} className="min-h-[40px] text-fg underline">
              Retry
            </button>
          </p>
        )}
      </Card>
    </section>
  );
}

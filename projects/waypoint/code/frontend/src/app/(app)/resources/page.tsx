'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Resource, ResourceStatus } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/common/error-state';
import { ResourceCard } from '@/components/resources/resource-card';
import { ResourceForm } from '@/components/resources/resource-form';
import { TopicPicker } from '@/components/learn/topic-picker';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';

const FILTERS: Array<{ value: ResourceStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'to_explore', label: 'To explore' },
  { value: 'using', label: 'Using' },
  { value: 'done_for_now', label: 'Done for now' },
];

export default function ResourcesPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<ResourceStatus | 'all'>('all');
  const [topicIds, setTopicIds] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  const topicId = topicIds[0] ?? null;

  useEffect(() => {
    // Set when arriving from a search result.
    setFocusId(new URLSearchParams(window.location.search).get('focus'));
  }, []);

  const refresh = useCallback(async () => {
    if (!space) return;
    setError(null);
    setLoading(true);
    try {
      const query = `spaceId=${space.id}${filter === 'all' ? '' : `&status=${filter}`}${topicId ? `&conceptId=${topicId}` : ''}`;
      setResources(await api.get<Resource[]>(`/resources?${query}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your resources.');
    } finally {
      setLoading(false);
    }
  }, [space, filter, topicId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (focusId && resources) document.getElementById(`resource-${focusId}`)?.scrollIntoView({ block: 'center' });
  }, [focusId, resources]);

  if (spaceLoading) return <PageSkeleton />;

  const filtered = filter !== 'all' || topicId !== null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-title leading-none text-fg">Resources</h1>
        {!adding && space && (
          <Button className="min-h-[40px]" onClick={() => setAdding(true)}>
            Add resource
          </Button>
        )}
      </div>

      {adding && space && (
        <Card>
          <ResourceForm
            spaceId={space.id}
            onCancel={() => setAdding(false)}
            onSaved={() => {
              setAdding(false);
              void refresh();
            }}
          />
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setFilter(f.value)}
              aria-pressed={filter === f.value}
              className={`min-h-[40px] rounded-md px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${filter === f.value ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {space && (
          <div className="space-y-1">
            <p className="text-small font-medium text-fg">Helping with</p>
            <TopicPicker spaceId={space.id} selected={topicIds} onChange={setTopicIds} single label="topics" addLabel="Filter by topic" />
          </div>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : resources === null ? (
        <Skeleton className="h-24 w-full" />
      ) : resources.length === 0 ? (
        filtered ? (
          <EmptyState icon="search" title="No resources match" hint="Nothing saved fits that status and topic. Change the filters above, or add a resource." />
        ) : (
          <EmptyState icon="book" title="Nothing saved yet" hint="Save a video, book or article that helps with something you are learning, and it will show up in your suggestions." />
        )
      ) : (
        <ul className={`space-y-3 transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
          {resources.map((resource) => (
            <li key={resource.id}>
              <ResourceCard resource={resource} highlighted={resource.id === focusId} onChanged={refresh} />
            </li>
          ))}
        </ul>
      )}
      {loading && resources !== null && (
        <p className="text-sm text-muted-fg" role="status">
          Updating…
        </p>
      )}
    </div>
  );
}

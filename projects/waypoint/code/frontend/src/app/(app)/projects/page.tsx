'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Project } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectList } from '@/components/projects/project-list';

export default function ProjectsPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!space) return;
    setError(null);
    try {
      setProjects(await api.get<Project[]>(`/projects?spaceId=${space.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your projects.');
    }
  }, [space]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!space || !title.trim() || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const project = await api.post<Project>('/projects', { spaceId: space.id, title: title.trim(), status: 'active' });
      setProjects((prev) => [project, ...(prev ?? [])]);
      setTitle('');
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Could not start that project. Your title is still here; try again.');
    } finally {
      setCreating(false);
    }
  }

  if (spaceLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <h1 className="text-title leading-none text-fg">Projects</h1>

      <form onSubmit={handleCreate} className="space-y-2">
        <div className="flex gap-2">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What are you making?"
            className="min-h-[44px] flex-1"
            aria-label="New project title"
          />
          <Button type="submit" disabled={creating || !title.trim()} className="min-h-[44px]">
            {creating ? 'Starting…' : 'Start'}
          </Button>
        </div>
        {createError && (
          <p className="text-sm text-danger" role="alert">
            {createError}
          </p>
        )}
      </form>

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : projects === null ? (
        <Skeleton className="h-24 w-full" />
      ) : projects.length === 0 ? (
        <EmptyState icon="tool" title="Nothing being made yet" hint="A project is something you want to make, big or tiny. Name it above to start. Practice sessions can be linked to it later." />
      ) : (
        <ProjectList projects={projects} />
      )}
    </div>
  );
}

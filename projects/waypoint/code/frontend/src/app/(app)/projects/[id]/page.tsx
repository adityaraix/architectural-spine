'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { useSpaces } from '@/lib/space-context';
import type { ProjectDetail } from '@/types/api';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { ProjectHeader } from '@/components/projects/project-header';
import { NextStepField } from '@/components/projects/next-step-field';
import { LinkedTopics } from '@/components/projects/linked-topics';
import { ProjectSessions } from '@/components/projects/project-sessions';
import { CreationsSection } from '@/components/projects/creations-section';
import { ProjectLinks } from '@/components/projects/project-links';

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { spaces } = useSpaces();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setProject(await api.get<ProjectDetail>(`/projects/${params.id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this project.');
    }
  }, [params.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (error && !project) return <ErrorState message={error} onRetry={refresh} />;
  if (!project) return <PageSkeleton />;

  const space = spaces.find((s) => s.id === project.spaceId);

  return (
    <div className="space-y-8">
      <Link href="/projects" className="inline-flex min-h-[40px] items-center text-sm text-muted-fg underline underline-offset-2">
        All projects
      </Link>
      <ProjectHeader project={project} onChanged={refresh} />
      <NextStepField key={project.id} projectId={project.id} nextStep={project.nextStep} onSaved={refresh} />
      {error && <ErrorState message={error} onRetry={refresh} />}
      <LinkedTopics projectId={project.id} spaceId={project.spaceId} links={project.projectConcepts} onChanged={refresh} />
      {space ? (
        <>
          <ProjectSessions projectId={project.id} space={space} sessions={project.practiceSessions} onLogged={refresh} />
          <CreationsSection projectId={project.id} space={space} creations={project.creations} onChanged={refresh} />
        </>
      ) : (
        <p className="text-sm text-muted-fg" role="status">
          Loading your space…
        </p>
      )}
      <ProjectLinks projectId={project.id} spaceId={project.spaceId} />
    </div>
  );
}

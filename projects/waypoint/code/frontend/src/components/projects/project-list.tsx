import Link from 'next/link';
import { PROJECT_STATUS_LABEL, groupProjects } from '@/lib/create-labels';
import type { Project } from '@/types/api';
import { Badge } from '@/components/ui/badge';

function Row({ project }: { project: Project }) {
  return (
    <li>
      <Link
        href={`/projects/${project.id}`}
        className="flex min-h-[56px] items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-2.5 transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <span className="min-w-0">
          <span className="block break-words font-medium text-fg">{project.title}</span>
          {project.nextStep && <span className="block break-words text-sm text-muted-fg">Next: {project.nextStep}</span>}
        </span>
        <Badge tone={project.status === 'active' ? 'accent' : project.status === 'finished' ? 'success' : 'neutral'} className="shrink-0">
          {PROJECT_STATUS_LABEL[project.status]}
        </Badge>
      </Link>
    </li>
  );
}

function Group({ id, heading, projects }: { id: string; heading: string; projects: Project[] }) {
  if (projects.length === 0) return null;
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="eyebrow">
        {heading}
      </h2>
      <ul className="space-y-2">
        {projects.map((p) => (
          <Row key={p.id} project={p} />
        ))}
      </ul>
    </section>
  );
}

/** Projects grouped by status: in progress first, then ideas and on hold, then finished and archived (collapsed). */
export function ProjectList({ projects }: { projects: Project[] }) {
  const groups = groupProjects(projects);
  return (
    <div className="space-y-6">
      <Group id="projects-active" heading="In progress" projects={groups.active} />
      <Group id="projects-waiting" heading="Ideas and on hold" projects={groups.waiting} />
      {groups.done.length > 0 && (
        <details className="group space-y-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center eyebrow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            Finished and archived ({groups.done.length})
          </summary>
          <ul className="space-y-2 pt-2">
            {groups.done.map((p) => (
              <Row key={p.id} project={p} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

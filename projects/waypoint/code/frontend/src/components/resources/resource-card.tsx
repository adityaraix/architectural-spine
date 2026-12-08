'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import type { LinkType, Resource, ResourceStatus } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FileAttachments } from '@/components/files/file-attachments';
import { useConfirm } from '@/components/ui/confirm';
import { RESOURCE_KIND_LABEL } from '@/components/learn/labels';

const STATUS_LABEL: Record<ResourceStatus, string> = {
  to_explore: 'To explore',
  using: 'Using',
  done_for_now: 'Done for now',
};
const STATUSES: ResourceStatus[] = ['to_explore', 'using', 'done_for_now'];

export function ResourceCard({
  resource,
  highlighted = false,
  onChanged,
}: {
  resource: Resource;
  highlighted?: boolean;
  onChanged: () => void;
}) {
  const confirm = useConfirm();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  const links: Array<{ key: string; label: string; href: string; type: LinkType; id: string }> = [
    ...resource.resourceConcepts.map((l) => ({ key: `c${l.conceptId}`, label: l.concept.title, href: `/map/${l.conceptId}`, type: 'concept' as const, id: l.conceptId })),
    ...resource.resourceProjects.map((l) => ({ key: `p${l.projectId}`, label: l.project.title, href: `/projects/${l.projectId}`, type: 'project' as const, id: l.projectId })),
    ...resource.resourceGoals.map((l) => ({ key: `g${l.goalId}`, label: l.goal.title, href: `/goals/${l.goalId}`, type: 'goal' as const, id: l.goalId })),
  ];

  return (
    <Card id={`resource-${resource.id}`} className={`space-y-2 ${highlighted ? 'border-accent' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {resource.url ? (
            <a href={resource.url} target="_blank" rel="noopener noreferrer" className="font-medium text-fg hover:underline">
              {resource.title}
            </a>
          ) : (
            <p className="font-medium text-fg">{resource.title}</p>
          )}
          {resource.author && <p className="text-sm text-muted-fg">{resource.author}</p>}
        </div>
        <Badge>{RESOURCE_KIND_LABEL[resource.kind] ?? resource.kind}</Badge>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {links.map((l) => (
          <span key={l.key} className="inline-flex items-center rounded-sm border border-border pl-2 font-mono text-label text-muted-fg">
            <Link href={l.href} className="inline-flex min-h-[32px] items-center hover:text-fg">
              {l.label}
            </Link>
            {links.length > 1 && (
              <button
                type="button"
                aria-label={`Unlink ${l.label}`}
                disabled={busy}
                onClick={() => run(() => api.delete(`/resources/${resource.id}/links/${l.type}/${l.id}`))}
                className="flex h-8 w-8 items-center justify-center hover:text-danger focus-visible:outline focus-visible:outline-2"
              >
                <span aria-hidden>×</span>
              </button>
            )}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy}
            onClick={() => resource.status !== s && run(() => api.patch(`/resources/${resource.id}`, { status: s }))}
            aria-pressed={resource.status === s}
            aria-label={`Mark ${resource.title} as ${STATUS_LABEL[s]}`}
            className={`min-h-[40px] rounded-md px-3 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${resource.status === s ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
        <Button
          variant="ghost"
          aria-label={`Delete ${resource.title}`}
          className="ml-auto min-h-[40px] px-3 text-xs"
          disabled={busy}
          onClick={async () => {
            if (await confirm({ title: `Delete "${resource.title}"?`, message: 'The resource is removed; the topics it helped are kept.', tone: 'danger', confirmLabel: 'Delete resource' })) run(() => api.delete(`/resources/${resource.id}`));
          }}
        >
          Delete
        </Button>
      </div>
      <FileAttachments target={{ resourceId: resource.id }} label="Attach a PDF" canExtract />
      {error && <p className="text-sm text-danger" role="alert">
          {error}
        </p>}
    </Card>
  );
}

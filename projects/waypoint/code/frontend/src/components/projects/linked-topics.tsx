'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { CONCEPT_ROLE_LABEL, conceptRoleLabel } from '@/lib/create-labels';
import type { Concept, ProjectConceptLink, ProjectConceptRole } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';

const selectClass = 'min-h-[44px] rounded-md border border-border bg-surface px-2.5 text-sm text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

export function LinkedTopics({ projectId, spaceId, links, onChanged }: { projectId: string; spaceId: string; links: ProjectConceptLink[]; onChanged: () => void }) {
  const toast = useToast();
  const topicId = useId();
  const roleId = useId();
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [conceptId, setConceptId] = useState('');
  const [role, setRole] = useState<ProjectConceptRole>('uses');
  const [busy, setBusy] = useState(false);

  function load() {
    setLoadError(null);
    api
      .get<Concept[]>(`/concepts?spaceId=${spaceId}`, { keepMs: 30_000 })
      .then(setConcepts)
      .catch((err) => setLoadError(err instanceof ApiError ? err.message : 'Could not load your topics.'));
  }
  useEffect(load, [spaceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const linked = new Set(links.map((l) => l.conceptId));
  const linkable = concepts.filter((c) => !linked.has(c.id));

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!conceptId || busy) return;
    setBusy(true);
    try {
      await api.post(`/projects/${projectId}/concepts`, { conceptId, role });
      setConceptId('');
      onChanged();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not link that topic. Try again.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function remove(link: ProjectConceptLink) {
    try {
      await api.delete(`/projects/${projectId}/concepts/${link.conceptId}`);
      onChanged();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : `Could not unlink ${link.concept.title}. Try again.`, tone: 'error' });
    }
  }

  return (
    <Card className="space-y-3">
      <h2 className="eyebrow">Topics in this project</h2>
      {links.length === 0 ? (
        <p className="text-sm text-muted-fg">No topics linked yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {links.map((link) => (
            <li key={link.conceptId} className="flex min-h-[44px] items-center justify-between gap-2 py-1 text-sm">
              <span className="min-w-0 break-words text-fg">
                {link.concept.title} <Badge className="ml-1">{conceptRoleLabel(link.role)}</Badge>
              </span>
              <Button type="button" variant="ghost" onClick={() => remove(link)} aria-label={`Unlink ${link.concept.title}`} className="min-h-[40px] shrink-0 text-muted-fg">
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      {loadError && (
        <p className="text-sm text-danger" role="alert">
          {loadError}{' '}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </p>
      )}
      {linkable.length > 0 && (
        <form onSubmit={add} className="flex flex-wrap items-end gap-2 pt-2">
          <div className="min-w-0 flex-1 space-y-1.5" style={{ minWidth: '10rem' }}>
            <label htmlFor={topicId} className="block text-small font-medium text-fg">
              Add a topic
            </label>
            <select id={topicId} value={conceptId} onChange={(e) => setConceptId(e.target.value)} className={`${selectClass} w-full`}>
              <option value="">Choose a topic…</option>
              {linkable.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={roleId} className="block text-small font-medium text-fg">
              How it relates
            </label>
            <select id={roleId} value={role} onChange={(e) => setRole(e.target.value as ProjectConceptRole)} className={selectClass}>
              {(Object.keys(CONCEPT_ROLE_LABEL) as ProjectConceptRole[]).map((r) => (
                <option key={r} value={r}>
                  {CONCEPT_ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" variant="secondary" disabled={!conceptId || busy} className="min-h-[44px]">
            Link
          </Button>
        </form>
      )}
    </Card>
  );
}

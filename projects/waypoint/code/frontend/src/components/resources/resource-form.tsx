'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { materialKind } from '@/lib/study';
import type { Goal, Project, Resource, ResourceKind } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TopicPicker } from '@/components/learn/topic-picker';
import { RESOURCE_KIND_LABEL } from '@/components/learn/labels';

export const RESOURCE_KINDS: ResourceKind[] = ['url', 'youtube', 'article', 'book', 'course', 'song', 'artist', 'other'];

/**
 * Saves a resource. It has to help something, so at least one topic, project or goal must be picked (the server
 * enforces the same rule: a resource nothing links to would be lost in the list). `defaults` pre-selects links when
 * it is opened from a goal or topic. The kind is guessed from the link until the person chooses one themselves.
 */
export function ResourceForm({
  spaceId,
  defaults = {},
  onSaved,
  onCancel,
}: {
  spaceId: string;
  defaults?: { conceptIds?: string[]; projectIds?: string[]; goalIds?: string[] };
  onSaved: (resource: Resource) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [kind, setKind] = useState<ResourceKind>('url');
  const [kindChosen, setKindChosen] = useState(false);
  const [conceptIds, setConceptIds] = useState<string[]>(defaults.conceptIds ?? []);
  const [projectIds, setProjectIds] = useState<string[]>(defaults.projectIds ?? []);
  const [goalIds, setGoalIds] = useState<string[]>(defaults.goalIds ?? []);
  const [projects, setProjects] = useState<Project[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<Project[]>(`/projects?spaceId=${spaceId}`).then(setProjects).catch(() => setProjects([]));
    api.get<Goal[]>(`/goals?spaceId=${spaceId}`).then(setGoals).catch(() => setGoals([]));
  }, [spaceId]);

  const linkCount = conceptIds.length + projectIds.length + goalIds.length;

  function onUrl(value: string) {
    setUrl(value);
    if (!kindChosen && value.trim()) setKind(materialKind(value));
  }

  function toggle(list: string[], set: (ids: string[]) => void, id: string) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving || !title.trim() || linkCount === 0) return;
    setSaving(true);
    setError(null);
    try {
      const resource = await api.post<Resource>('/resources', {
        spaceId,
        title: title.trim(),
        url: url.trim() || undefined,
        kind,
        conceptIds,
        projectIds,
        goalIds,
      });
      onSaved(resource);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save this resource.');
    } finally {
      setSaving(false);
    }
  }

  const chip = (on: boolean) =>
    `min-h-[40px] rounded-md border px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${on ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg hover:text-fg'}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Input label="Link (optional)" type="url" value={url} onChange={(e) => onUrl(e.target.value)} placeholder="https://" />
        <div className="space-y-1.5">
          <label htmlFor="resource-kind" className="block text-small font-medium text-fg">
            What kind is it?
          </label>
          <select
            id="resource-kind"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as ResourceKind);
              setKindChosen(true);
            }}
            className="min-h-[44px] w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
          >
            {RESOURCE_KINDS.map((k) => (
              <option key={k} value={k}>
                {RESOURCE_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-small font-medium text-fg">What does it help with? (pick at least one)</legend>
        <p className="text-caption text-muted-fg">A resource is saved against the topic, goal or project it helps, so it turns up when you work on that and never gets lost in a long list.</p>
        <TopicPicker spaceId={spaceId} selected={conceptIds} onChange={setConceptIds} label="topics" addLabel="Add a topic" />
        {(goals.length > 0 || projects.length > 0) && (
          <div className="flex flex-wrap gap-2">
            {goals.map((g) => (
              <button key={g.id} type="button" onClick={() => toggle(goalIds, setGoalIds, g.id)} aria-pressed={goalIds.includes(g.id)} className={chip(goalIds.includes(g.id))}>
                Goal: {g.title}
              </button>
            ))}
            {projects.map((p) => (
              <button key={p.id} type="button" onClick={() => toggle(projectIds, setProjectIds, p.id)} aria-pressed={projectIds.includes(p.id)} className={chip(projectIds.includes(p.id))}>
                Project: {p.title}
              </button>
            ))}
          </div>
        )}
        {linkCount === 0 && <p className="text-caption text-fg">Choose at least one before you can save.</p>}
      </fieldset>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="min-h-[44px]" disabled={saving || !title.trim() || linkCount === 0}>
          {saving ? 'Saving...' : 'Save resource'}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" className="min-h-[44px]" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

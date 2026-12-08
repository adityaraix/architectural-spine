'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import type { GoalDetail, GoalStatus, Project } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { ErrorState } from '@/components/common/error-state';
import { ResourceCard } from '@/components/resources/resource-card';
import { ResourceForm } from '@/components/resources/resource-form';
import { TopicPicker } from '@/components/learn/topic-picker';
import { GOAL_STATUS_HINT, GOAL_STATUS_LABEL } from '@/components/learn/labels';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';

const STATUSES: GoalStatus[] = ['active', 'paused', 'archived'];

export default function GoalDetailPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [goal, setGoal] = useState<GoalDetail | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [why, setWhy] = useState('');
  const [edited, setEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [addingResource, setAddingResource] = useState(false);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const detail = await api.get<GoalDetail>(`/goals/${params.id}`);
      setGoal(detail);
      // The project list only feeds the "add a project" picker: if it fails the goal is still usable.
      api.get<Project[]>(`/projects?spaceId=${detail.spaceId}`).then(setProjects).catch(() => setProjects([]));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this goal.');
    }
  }, [params.id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Fill the form from the server once, but never overwrite what the user is typing.
  useEffect(() => {
    if (goal && !edited) {
      setTitle(goal.title);
      setWhy(goal.why ?? '');
    }
  }, [goal, edited]);

  /** Runs a change to the goal's links; any failure is shown as a toast and the page is refreshed so it matches the server. */
  async function change(action: () => Promise<unknown>, failure: string) {
    try {
      await action();
      await refresh();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : failure, tone: 'error' });
    }
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!goal) return <PageSkeleton />;

  const linkedConcepts = new Set(goal.goalConcepts.map((l) => l.conceptId));
  const linkedProjects = new Set(goal.goalProjects.map((l) => l.projectId));

  async function save() {
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    try {
      await api.patch(`/goals/${params.id}`, { title: title.trim() || goal!.title, why: why.trim() || null });
      setEdited(false);
      setSaved(true);
      await refresh();
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Could not save. Your changes are still here; try again.');
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(status: GoalStatus) {
    if (status === goal!.status) return;
    try {
      await api.patch(`/goals/${params.id}`, { status });
      toast.show({ message: `Goal ${GOAL_STATUS_LABEL[status].toLowerCase()}.`, tone: 'success' });
      await refresh();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not change the status. Try again.', tone: 'error' });
    }
  }

  async function remove() {
    if (!(await confirm({ title: `Delete the goal "${goal!.title}"?`, message: 'Its topics, projects and resources are kept.', tone: 'danger', confirmLabel: 'Delete goal' }))) return;
    try {
      await api.delete(`/goals/${params.id}`);
      router.push('/goals');
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not delete this goal. Try again.', tone: 'error' });
    }
  }

  const chip = 'inline-flex items-center rounded-md border border-border pl-3 text-sm';
  const removeButton = 'flex h-10 w-10 items-center justify-center text-muted-fg hover:text-danger focus-visible:outline focus-visible:outline-2';

  return (
    <div className="space-y-6">
      <Link href="/goals" className="inline-flex min-h-[40px] items-center text-sm text-muted-fg hover:text-fg">
        ← Goals
      </Link>
      <h1 className="sr-only">{goal.title}</h1>

      <Card className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-small font-medium text-fg">Status</legend>
          <div className="flex flex-wrap items-center gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={goal.status === s}
                onClick={() => void setStatus(s)}
                className={`min-h-[40px] rounded-md px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${goal.status === s ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
              >
                {GOAL_STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-fg">{GOAL_STATUS_HINT[goal.status]} Status changes save as soon as you choose one.</p>
        </fieldset>

        <div className="space-y-3 border-t border-border pt-4">
          <Input
            label="Goal"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setEdited(true);
              setSaved(false);
            }}
          />
          <Input
            label="Why"
            value={why}
            onChange={(e) => {
              setWhy(e.target.value);
              setEdited(true);
              setSaved(false);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={save} disabled={!edited || saving} className="min-h-[44px]">
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
            <span className="text-sm text-muted-fg" role="status">
              {edited ? 'Unsaved changes to the goal and why.' : saved ? 'Saved.' : 'The goal and why save when you press Save changes.'}
            </span>
          </div>
          {saveError && (
            <p className="text-sm text-danger" role="alert">
              {saveError}
            </p>
          )}
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="eyebrow">Topics that serve this goal</h2>
        {goal.goalConcepts.length === 0 ? (
          <p className="text-sm text-muted-fg">None yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {goal.goalConcepts.map((l) => (
              <li key={l.conceptId} className={chip}>
                <Link href={`/map/${l.conceptId}`} className="text-fg hover:underline">
                  {l.concept.title}
                </Link>
                <button
                  type="button"
                  aria-label={`Remove ${l.concept.title}`}
                  onClick={() => void change(() => api.delete(`/goals/${params.id}/concepts/${l.conceptId}`), 'Could not remove that topic. Try again.')}
                  className={removeButton}
                >
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <TopicPicker
          spaceId={goal.spaceId}
          selected={[]}
          exclude={[...linkedConcepts]}
          single
          label="topics"
          addLabel="Add a topic"
          onChange={(ids) => {
            if (ids[0]) void change(() => api.post(`/goals/${params.id}/concepts`, { conceptId: ids[0] }), 'Could not add that topic. Try again.');
          }}
        />
      </Card>

      <Card className="space-y-3">
        <h2 className="eyebrow">Projects that serve this goal</h2>
        {goal.goalProjects.length === 0 ? (
          <p className="text-sm text-muted-fg">None yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {goal.goalProjects.map((l) => (
              <li key={l.projectId} className={chip}>
                <Link href={`/projects/${l.projectId}`} className="text-fg hover:underline">
                  {l.project.title}
                </Link>
                <button
                  type="button"
                  aria-label={`Remove ${l.project.title}`}
                  onClick={() => void change(() => api.delete(`/goals/${params.id}/projects/${l.projectId}`), 'Could not remove that project. Try again.')}
                  className={removeButton}
                >
                  <span aria-hidden>×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {projects.some((p) => !linkedProjects.has(p.id)) && (
          <div className="space-y-1.5">
            <label htmlFor="goal-add-project" className="block text-small font-medium text-fg">
              Add a project
            </label>
            <select
              id="goal-add-project"
              value=""
              onChange={(e) => {
                const projectId = e.target.value;
                if (projectId) void change(() => api.post(`/goals/${params.id}/projects`, { projectId }), 'Could not add that project. Try again.');
              }}
              className="min-h-[44px] max-w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
            >
              <option value="">Choose a project…</option>
              {projects
                .filter((p) => !linkedProjects.has(p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </div>
        )}
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="eyebrow">Resources for this goal</h2>
          {!addingResource && (
            <Button variant="secondary" className="min-h-[40px]" onClick={() => setAddingResource(true)}>
              Add resource
            </Button>
          )}
        </div>
        {addingResource && (
          <Card>
            <ResourceForm
              spaceId={goal.spaceId}
              defaults={{ goalIds: [goal.id] }}
              onCancel={() => setAddingResource(false)}
              onSaved={() => {
                setAddingResource(false);
                void refresh();
              }}
            />
          </Card>
        )}
        {goal.resourceGoals.length === 0 && !addingResource && <p className="text-sm text-muted-fg">Nothing saved for this goal yet.</p>}
        <ul className="space-y-3">
          {goal.resourceGoals.map((l) => (
            <li key={l.resource.id}>
              <ResourceCard resource={l.resource} onChanged={refresh} />
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-4">
        <Button variant="danger" className="min-h-[44px]" onClick={remove}>
          Delete goal
        </Button>
      </div>
    </div>
  );
}

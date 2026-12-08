'use client';

import { useId, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { PROJECT_STATUS_LABEL, PROJECT_STATUS_ORDER } from '@/lib/create-labels';
import type { ProjectDetail, ProjectStatus } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';

/** The one h1 of the project page: title and description (editable in place) and the status control. */
export function ProjectHeader({ project, onChanged }: { project: Pick<ProjectDetail, 'id' | 'title' | 'description' | 'status'>; onChanged: () => void }) {
  const toast = useToast();
  const statusId = useId();
  const descId = useId();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setTitle(project.title);
    setDescription(project.description ?? '');
    setError(null);
    setEditing(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/projects/${project.id}`, { title: title.trim(), description: description.trim() || null });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save those changes. Your edits are still here; try again.');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(status: ProjectStatus) {
    try {
      await api.patch(`/projects/${project.id}`, { status });
      onChanged();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not change the status. Try again.', tone: 'error' });
    }
  }

  return (
    <header className="space-y-3">
      {editing ? (
        <form onSubmit={save} className="space-y-3">
          <Input label="Project title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
          <div className="space-y-1.5">
            <label htmlFor={descId} className="block text-small font-medium text-fg">
              Description (optional)
            </label>
            <textarea
              id={descId}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
            />
          </div>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !title.trim()} className="min-h-[44px]">
              {busy ? 'Saving…' : 'Save changes'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)} disabled={busy} className="min-h-[44px]">
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h1 className="min-w-0 break-words text-title leading-tight text-fg">{project.title}</h1>
            <Button type="button" variant="secondary" onClick={startEdit} className="min-h-[40px]">
              Edit title and description
            </Button>
          </div>
          {project.description && <p className="break-words text-muted-fg">{project.description}</p>}
        </div>
      )}
      <div className="flex items-center gap-2">
        <label htmlFor={statusId} className="text-small font-medium text-fg">
          Status
        </label>
        <select
          id={statusId}
          value={project.status}
          onChange={(e) => changeStatus(e.target.value as ProjectStatus)}
          className="min-h-[40px] rounded-md border border-border bg-surface px-2.5 text-sm text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {PROJECT_STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {PROJECT_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { packForDomain } from '@/types/api';
import type { Creation, PackSummary, Space } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useConfirm } from '@/components/ui/confirm';
import { useToast } from '@/components/ui/toast';
import { ConceptPicker } from '@/components/common/concept-picker';
import { FileAttachments } from '@/components/files/file-attachments';

export function CreationRow({ creation, onChanged, kindOptions = [] }: { creation: Creation; onChanged: () => void; kindOptions?: string[] }) {
  const confirm = useConfirm();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(creation.title);
  const [kind, setKind] = useState(creation.kind);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !kind.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/creations/${creation.id}`, { title: title.trim(), kind: kind.trim() });
      setEditing(false);
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save that. Your edits are still here; try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm({ title: `Delete "${creation.title}"?`, message: 'Its attached files go with it. This cannot be undone.', tone: 'danger', confirmLabel: 'Delete' });
    if (!ok) return;
    try {
      await api.delete(`/creations/${creation.id}`);
      onChanged();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not delete that. Try again.', tone: 'error' });
    }
  }

  return (
    <li className="space-y-2 text-sm text-fg">
      {editing ? (
        <form onSubmit={save} className="space-y-2">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
          <Input label="What kind of thing is it?" value={kind} onChange={(e) => setKind(e.target.value)} list={`kinds-${creation.id}`} required />
          <datalist id={`kinds-${creation.id}`}>
            {kindOptions.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !title.trim() || !kind.trim()} className="min-h-[44px]">
              {busy ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)} disabled={busy} className="min-h-[44px]">
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="min-w-0 break-words">
            <span className="font-medium">{creation.title}</span> <Badge>{creation.kind}</Badge>
          </p>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              className="min-h-[40px]"
              aria-label={`Edit ${creation.title}`}
              onClick={() => {
                setTitle(creation.title);
                setKind(creation.kind);
                setError(null);
                setEditing(true);
              }}
            >
              Edit
            </Button>
            <Button type="button" variant="ghost" className="min-h-[40px] text-danger" aria-label={`Delete ${creation.title}`} onClick={remove}>
              Delete
            </Button>
          </div>
        </div>
      )}
      <FileAttachments target={{ creationId: creation.id }} label="Attach a recording or file" />
    </li>
  );
}

export function CreationsSection({ projectId, space, creations, onChanged }: { projectId: string; space: Space; creations: Creation[]; onChanged: () => void }) {
  const toast = useToast();
  const [packs, setPacks] = useState<PackSummary[]>([]);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('');
  const [conceptIds, setConceptIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suggestions only: if the template list is unavailable, any text still works.
  useEffect(() => {
    api.get<PackSummary[]>('/packs', { keepMs: 300_000 }).then(setPacks).catch(() => setPacks([]));
  }, []);
  const kindOptions = packForDomain(packs, space.domainKey)?.creationKinds ?? [];

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !kind.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.post('/creations', { spaceId: space.id, projectId, title: title.trim(), kind: kind.trim(), conceptIds });
      setTitle('');
      setKind('');
      setConceptIds([]);
      toast.show({ message: 'Creation saved.', tone: 'success' });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save that creation. Your entry is still here; try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="project-creations" className="space-y-3">
      <h2 id="project-creations" className="eyebrow">
        Creations
      </h2>
      <Card className="space-y-3">
        {creations.length === 0 ? (
          <p className="text-sm text-muted-fg">Nothing made yet. Save a recording, a piece or a draft below.</p>
        ) : (
          <ul className="space-y-5">
            {creations.map((c) => (
              <CreationRow key={c.id} creation={c} onChanged={onChanged} kindOptions={kindOptions} />
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <form onSubmit={create} className="space-y-3">
          <h3 className="text-small font-medium text-fg">Save a creation</h3>
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          <Input label="What kind of thing is it?" value={kind} onChange={(e) => setKind(e.target.value)} list="creation-kinds" />
          <datalist id="creation-kinds">
            {kindOptions.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <div className="space-y-1.5">
            <p className="text-small font-medium text-fg">Topics it shows (optional)</p>
            <ConceptPicker spaceId={space.id} selected={conceptIds} onChange={setConceptIds} />
          </div>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy || !title.trim() || !kind.trim()} className="min-h-[44px]">
            {busy ? 'Saving…' : 'Save creation'}
          </Button>
        </form>
      </Card>
    </section>
  );
}

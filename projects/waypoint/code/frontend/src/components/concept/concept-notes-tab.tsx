'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { useDock } from '@/lib/dock-context';
import { withTopicLink } from '@/lib/note-attach';
import type { ConceptDetail, Note } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useToast } from '@/components/ui/toast';
import { plainPreview } from '@/lib/markdown-preview';

export function ConceptNotesTab({ concept, onChanged }: { concept: ConceptDetail; onChanged: () => void }) {
  const dock = useDock();
  const toast = useToast();
  const [picking, setPicking] = useState(false);
  const [all, setAll] = useState<Note[] | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!picking || all) return;
    api
      .get<Note[]>(`/notes?spaceId=${concept.spaceId}`)
      .then(setAll)
      .catch(() => setError('Could not load your notes.'));
  }, [picking, all, concept.spaceId]);

  const here = useMemo(() => new Set(concept.notes.map((n) => n.id)), [concept.notes]);
  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (all ?? []).filter((n) => !here.has(n.id) && (!q || n.title.toLowerCase().includes(q) || n.bodyMd.toLowerCase().includes(q))).slice(0, 20);
  }, [all, here, query]);

  async function attach(note: Note) {
    setError(null);
    try {
      await api.patch(`/notes/${note.id}`, { bodyMd: withTopicLink(note.bodyMd, concept.title) });
      toast.show({ message: `Attached “${note.title || 'Untitled'}” to ${concept.title}.` });
      setAll(null);
      setPicking(false);
      onChanged();
    } catch {
      setError('Could not attach that note.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => dock.setOpen(true)}>
          <Icon name="panel" className="mr-2 h-4 w-4" />
          Write a note beside this
        </Button>
        <Button variant="secondary" onClick={() => setPicking((v) => !v)} aria-expanded={picking}>
          Attach an existing note
        </Button>
      </div>
      <p className="text-sm text-muted-fg">
        A note belongs to you, not to a page. Notes shown here either mention <span className="font-mono text-small">[[{concept.title}]]</span> or were written beside this topic. The same note also appears in Notes and in search.
      </p>

      {picking && (
        <div className="space-y-3 rounded-lg border border-border bg-surface p-4">
          <input
            aria-label="Find a note to attach"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your notes"
            className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none"
          />
          {all === null ? (
            <p className="text-sm text-muted-fg">Loading…</p>
          ) : candidates.length === 0 ? (
            <p className="text-sm text-muted-fg">No other notes to attach.</p>
          ) : (
            <ul className="divide-y divide-border">
              {candidates.map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate text-sm text-fg">{n.title || 'Untitled'}</span>
                  <Button variant="secondary" onClick={() => attach(n)} className="px-3 py-1 text-sm" aria-label={`Attach ${n.title || 'Untitled'}`}>
                    Attach
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}

      {concept.notes.length === 0 ? (
        <div className="dot-field rounded-lg border border-border px-5 py-10 text-center">
          <p className="text-sm font-medium text-fg">No notes about this topic yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-fg">Write one beside this page while you learn, or attach one you already have.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {concept.notes.map((n) => (
            <li key={n.id}>
              <Link href={`/notes/${n.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-muted/60">
                <span className="min-w-0 truncate text-sm font-medium text-fg">{n.title || plainPreview(n.excerpt, 80) || 'Untitled'}</span>
                <span className="flex flex-shrink-0 items-center gap-3 font-mono text-label uppercase tracking-wider text-muted-fg">
                  {n.via === 'beside' ? 'Written here' : 'Linked'}
                  <span>{new Date(n.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

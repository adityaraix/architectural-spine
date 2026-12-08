'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import type { Note } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/common/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useToast } from '@/components/ui/toast';
import { plainPreview } from '@/lib/markdown-preview';
import { KIND_OPTIONS, notesEmptyMessage, type NoteKindFilter } from '@/components/notes/list-helpers';

export default function NotesPage() {
  const router = useRouter();
  const toast = useToast();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const [tag, setTag] = useState<string | null>(null);
  const [kind, setKind] = useState<NoteKindFilter>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(handle);
  }, [query]);

  const refresh = useCallback(async () => {
    setError(null);
    setLoading(true);
    const params = new URLSearchParams();
    if (tag) params.set('tag', tag);
    if (kind !== 'all') params.set('kind', kind);
    if (debouncedQuery) params.set('q', debouncedQuery);
    try {
      const rows = await api.get<Note[]>(`/notes${params.size ? `?${params}` : ''}`);
      setNotes(rows);
      // Tag chips come from the unfiltered list, so picking one doesn't hide the others.
      if (!tag && !debouncedQuery && kind === 'all') setAllTags([...new Set(rows.flatMap((n) => n.tags))].sort());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your notes.');
    } finally {
      setLoading(false);
    }
  }, [tag, kind, debouncedQuery]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleCreate() {
    setCreating(true);
    try {
      const note = await api.post<Note>('/notes', { title: '', bodyMd: '', tags: tag ? [tag] : [] });
      router.push(`/notes/${note.id}`);
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not create a note. Try again.', tone: 'error' });
    } finally {
      setCreating(false);
    }
  }

  async function togglePin(note: Note) {
    try {
      await api.patch(`/notes/${note.id}`, { pinned: !note.pinned });
      await refresh();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : `Could not ${note.pinned ? 'unpin' : 'pin'} that note.`, tone: 'error' });
    }
  }

  const { pinned, others } = useMemo(
    () => ({ pinned: (notes ?? []).filter((n) => n.pinned), others: (notes ?? []).filter((n) => !n.pinned) }),
    [notes],
  );

  function renderNote(note: Note) {
    const label = note.title || 'Untitled';
    return (
      <li key={note.id} className="relative">
        <Link href={`/notes/${note.id}`} className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          <Card interactive className="h-full pr-24">
            <p className="font-medium text-fg">
              {label}
              {note.kind === 'reflection' && (
                <Badge tone="accent" className="ml-2 align-middle">
                  Reflection
                </Badge>
              )}
            </p>
            <p className="line-clamp-2 text-sm text-muted-fg">{plainPreview(note.bodyMd) || 'Empty note'}</p>
            {note.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {note.tags.map((t) => (
                  <Badge key={t}>#{t}</Badge>
                ))}
              </div>
            )}
          </Card>
        </Link>
        <button
          type="button"
          onClick={() => togglePin(note)}
          aria-pressed={note.pinned}
          aria-label={note.pinned ? `Unpin ${label}` : `Pin ${label}`}
          className={`absolute right-2 top-2 min-h-[40px] min-w-[56px] rounded-md border px-2 font-mono text-label uppercase tracking-wider focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${note.pinned ? 'border-fg bg-fg text-bg' : 'border-border bg-surface text-muted-fg hover:text-fg'}`}
        >
          {note.pinned ? 'Pinned' : 'Pin'}
        </button>
      </li>
    );
  }

  const empty = notesEmptyMessage({ kind, tag, query: debouncedQuery });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-title leading-none text-fg">Notes</h1>
        <Button className="min-h-[40px]" onClick={handleCreate} disabled={creating}>
          {creating ? 'Creating...' : 'New note'}
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your notes" aria-label="Search your notes" />
        </div>
        <div className="flex rounded-md border border-border p-0.5" role="group" aria-label="Show">
          {KIND_OPTIONS.map((k) => (
            <button
              key={k.value}
              type="button"
              aria-pressed={kind === k.value}
              onClick={() => setKind(k.value)}
              className={`min-h-[40px] flex-1 rounded px-3 text-sm focus-visible:outline focus-visible:outline-2 ${kind === k.value ? 'bg-accent text-accent-fg' : 'text-muted-fg hover:text-fg'}`}
            >
              {k.label}
            </button>
          ))}
        </div>
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by tag">
          {allTags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(tag === t ? null : t)}
              aria-pressed={tag === t}
              className={`min-h-[40px] rounded-md border px-3 text-xs focus-visible:outline focus-visible:outline-2 ${tag === t ? 'border-fg bg-fg text-bg' : 'border-border text-muted-fg hover:text-fg'}`}
            >
              #{t}
            </button>
          ))}
          {tag && (
            <button type="button" onClick={() => setTag(null)} className="min-h-[40px] px-2 text-xs text-fg underline">
              Clear tag
            </button>
          )}
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : notes === null ? (
        <Skeleton className="h-24 w-full" />
      ) : notes.length === 0 ? (
        <EmptyState icon={empty.filtered ? 'search' : 'notes'} title={empty.title} hint={empty.hint} />
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
          {pinned.length > 0 && (
            <section className="space-y-2" aria-labelledby="pinned-heading">
              <h2 id="pinned-heading" className="eyebrow">
                Pinned
              </h2>
              <ul className="stagger space-y-2">{pinned.map(renderNote)}</ul>
            </section>
          )}
          {others.length > 0 && (
            <section className="space-y-2">
              {pinned.length > 0 && (
                <h2 id="others-heading" className="eyebrow">
                  Everything else
                </h2>
              )}
              <ul className="stagger space-y-2">{others.map(renderNote)}</ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

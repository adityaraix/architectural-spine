'use client';

import { BlockInserter } from '@/components/blocks/block-inserter';
import { insertAtSelection } from '@/lib/insert-text';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import { useAutosave } from '@/lib/use-autosave';
import type { Concept, Note } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Menu } from '@/components/ui/menu';
import { useToast } from '@/components/ui/toast';
import { ErrorState } from '@/components/common/error-state';
import dynamic from 'next/dynamic';

// The AI panel is only needed when someone asks for help, so it loads when "AI help" is opened.
const AssistPanel = dynamic(() => import('@/components/notes/assist-panel').then((m) => m.AssistPanel), { loading: () => <div className="h-24 animate-pulse rounded-lg bg-muted" /> });
import { MarkdownView } from '@/components/notes/markdown-view';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';

type Draft = Partial<Pick<Note, 'title' | 'bodyMd' | 'tags' | 'pinned'>>;

/** The note changes under a new id without remounting, so the editor is keyed by id: its pending save belongs to one note. */
export default function NoteEditorPage() {
  const params = useParams<{ id: string }>();
  return <NoteEditor key={params.id} id={params.id} />;
}

function NoteEditor({ id }: { id: string }) {
  const confirm = useConfirm();
  const toast = useToast();
  const router = useRouter();
  const { space } = useDefaultSpace();
  const [note, setNote] = useState<Note | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [tagInput, setTagInput] = useState('');
  const [creating, setCreating] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [assistOpen, setAssistOpen] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // Unsaved edits are merged and written in one PATCH, so quick typing across fields never sends an older value over a newer one.
  const autosave = useAutosave<Draft>({
    delay: 600,
    merge: (older, newer) => ({ ...older, ...newer }),
    save: async (draft) => {
      const saved = await api.patch<Note>(`/notes/${id}`, draft);
      // Only the server-computed link info is taken from the response; the text itself stays whatever is in the editor right now.
      setNote((current) => (current ? { ...current, linkedConcepts: saved.linkedConcepts, unresolvedLinks: saved.unresolvedLinks } : current));
    },
  });
  const { push, flush, discard } = autosave;

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setNote(await api.get<Note>(`/notes/${id}`));
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Could not load this note.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Arriving from "Get a short reading" (after a reflection is saved) opens the AI help straight away.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('assist') === '1') setAssistOpen(true);
  }, []);

  function edit(next: Draft) {
    setNote((current) => (current ? { ...current, ...next } : current));
    push(next);
  }

  function addTag() {
    const tag = tagInput.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-');
    if (!tag || !note) return;
    setTagInput('');
    if (note.tags.includes(tag)) return;
    edit({ tags: [...note.tags, tag] });
  }

  function onTagKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag();
    } else if (event.key === 'Backspace' && !tagInput && note?.tags.length) {
      edit({ tags: note.tags.slice(0, -1) });
    }
  }

  async function createConcept(title: string) {
    const spaceId = note?.spaceId ?? space?.id;
    if (!spaceId) {
      setCreateError('Set up your space first.');
      return;
    }
    setCreating(title);
    setCreateError(null);
    try {
      await flush();
      await api.post<Concept>('/concepts', { spaceId, title });
      await load();
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : `Could not create “${title}”. Try again.`);
    } finally {
      setCreating(null);
    }
  }

  async function archive() {
    try {
      await flush();
      await api.post(`/notes/${id}/archive`);
      toast.show({ message: 'Note archived.' });
      router.push('/notes');
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not archive this note. Try again.', tone: 'error' });
    }
  }

  async function remove() {
    if (!(await confirm({ title: 'Delete this note?', message: 'It is removed permanently.', tone: 'danger', confirmLabel: 'Delete note' }))) return;
    try {
      discard();
      await api.delete(`/notes/${id}`);
      router.push('/notes');
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not delete this note. Try again.', tone: 'error' });
    }
  }

  /** A download is a plain navigation to the export address; the server names the file. */
  function download(format: 'md' | 'txt') {
    const link = document.createElement('a');
    link.href = `/api/backend/notes/${id}/export?format=${format}`;
    link.download = '';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!note) return <PageSkeleton />;

  const linked = note.linkedConcepts ?? [];
  const unresolved = note.unresolvedLinks ?? [];
  const status = autosave.status;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href="/notes" className="inline-flex min-h-[40px] items-center text-sm text-muted-fg hover:text-fg">
          ← Notes
        </Link>
        <div className="flex items-center gap-2" role="status">
          {status === 'error' ? (
            <>
              <span className="text-xs text-danger">Not saved. Your text is still here.</span>
              <Button variant="secondary" className="min-h-[40px] px-3 text-xs" onClick={() => void autosave.retry()}>
                Retry
              </Button>
            </>
          ) : (
            <span className="text-xs text-muted-fg">{status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved' : ''}</span>
          )}
        </div>
      </div>

      <h1 className="sr-only">Edit note</h1>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Input
            value={note.title}
            onChange={(event) => edit({ title: event.target.value })}
            placeholder="Untitled"
            aria-label="Note title"
            className="border-none px-0 text-xl font-semibold shadow-none focus:ring-0"
          />
        </div>
        <button
          type="button"
          onClick={() => edit({ pinned: !note.pinned })}
          aria-pressed={note.pinned}
          aria-label="Pin this note to the top of your notes"
          className={`min-h-[40px] flex-shrink-0 rounded-md px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${note.pinned ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
        >
          {note.pinned ? 'Pinned' : 'Pin'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {note.tags.map((tag) => (
          <span key={tag} className="inline-flex items-center rounded-sm border border-border pl-2 font-mono text-label text-muted-fg">
            #{tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onClick={() => edit({ tags: note.tags.filter((t) => t !== tag) })}
              className="flex h-8 w-8 items-center justify-center hover:text-danger focus-visible:outline focus-visible:outline-2"
            >
              <span aria-hidden>×</span>
            </button>
          </span>
        ))}
        <input
          value={tagInput}
          onChange={(event) => setTagInput(event.target.value)}
          onKeyDown={onTagKey}
          placeholder="Add tag"
          aria-label="Add tag"
          className="min-h-[32px] w-24 bg-transparent text-xs text-fg placeholder:text-muted-fg focus:outline-none focus-visible:underline"
        />
        {tagInput.trim() && (
          <button type="button" onClick={addTag} className="min-h-[32px] rounded-sm border border-border px-2 text-xs text-fg hover:border-fg/50">
            Add tag
          </button>
        )}
      </div>

      <div className="flex gap-2" role="group" aria-label="Editor mode">
        {(['edit', 'preview'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`min-h-[40px] rounded-md px-4 text-sm capitalize focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${mode === m ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === 'edit' ? (
        <>
          <BlockInserter
            onInsert={(text) => {
              const el = bodyRef.current;
              const start = el?.selectionStart ?? note.bodyMd.length;
              const end = el?.selectionEnd ?? start;
              const next = insertAtSelection(note.bodyMd, start, end, text);
              edit({ bodyMd: next.value });
              requestAnimationFrame(() => {
                el?.focus();
                el?.setSelectionRange(next.cursor, next.cursor);
              });
            }}
          />
          <textarea
            ref={bodyRef}
            value={note.bodyMd}
            onChange={(event) => edit({ bodyMd: event.target.value })}
            placeholder="Write in markdown. Link a topic with [[Topic name]]. Draw with a ```mermaid, ```flow or ```table block."
            rows={20}
            aria-label="Note content"
            className="w-full resize-y rounded-md border border-border bg-surface p-3 font-mono text-sm text-fg focus:border-accent focus:outline-none"
          />

          <div className="space-y-3">
            <button
              type="button"
              aria-expanded={assistOpen}
              aria-controls="ai-help"
              onClick={() => setAssistOpen((v) => !v)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-fg hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              AI help
              <span aria-hidden className={`text-muted-fg transition-transform ${assistOpen ? 'rotate-180' : ''}`}>
                ▾
              </span>
              <span className="text-caption font-normal text-muted-fg">summarise, rewrite, quiz me</span>
            </button>
            <div id="ai-help" hidden={!assistOpen}>
              {assistOpen && (
                <AssistPanel
                  noteId={note.id}
                  spaceId={note.spaceId ?? space?.id ?? null}
                  isReflection={note.kind === 'reflection'}
                  body={note.bodyMd}
                  flush={flush}
                  onInsert={(markdown) => edit({ bodyMd: `${note.bodyMd.trimEnd()}\n\n${markdown}\n` })}
                  onReplace={(markdown) => edit({ bodyMd: markdown })}
                />
              )}
            </div>
          </div>

          {(linked.length > 0 || unresolved.length > 0) && (
            <Card className="space-y-2">
              <h2 className="eyebrow">Linked topics</h2>
              <div className="flex flex-wrap gap-2">
                {linked.map((c) => (
                  <Link key={c.id} href={`/map/${c.id}`} className="inline-flex min-h-[40px] items-center rounded-md border border-border px-3 text-sm text-fg hover:border-fg/50">
                    {c.title}
                  </Link>
                ))}
                {unresolved.map((title) => (
                  <span key={title} className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-fg">
                    {title}
                    <button
                      type="button"
                      disabled={creating === title}
                      onClick={() => createConcept(title)}
                      className="min-h-[40px] text-xs text-fg underline decoration-border underline-offset-4 hover:decoration-fg disabled:opacity-50"
                    >
                      {creating === title ? 'Creating...' : 'Create topic'}
                    </button>
                  </span>
                ))}
              </div>
              {createError && (
                <p className="text-sm text-danger" role="alert">
                  {createError}
                </p>
              )}
            </Card>
          )}
        </>
      ) : (
        <Card>
          <MarkdownView markdown={note.bodyMd} concepts={linked} />
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2">
        <Menu
          label="More actions"
          items={[
            { label: 'Download as Markdown', description: 'A .md file', onSelect: () => download('md') },
            { label: 'Download as text', description: 'A .txt file', onSelect: () => download('txt') },
            { label: 'Find topics in it (AI)', description: 'Pull topics out of this note', href: `/map/extract?note=${note.id}` },
            { label: 'Archive', description: 'Hide it from your notes', onSelect: () => void archive() },
            { label: 'Delete', description: 'Remove it for good', onSelect: () => void remove() },
          ]}
        />
      </div>
    </div>
  );
}

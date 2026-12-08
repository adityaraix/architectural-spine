'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { useAutosave } from '@/lib/use-autosave';
import { useToast } from '@/components/ui/toast';
import { useDock } from '@/lib/dock-context';
import { isAnyDialogOpen } from '@/components/ui/dialog';
import { noteHeadline, pageContextFor } from '@/lib/page-context';
import { useSpaces } from '@/lib/space-context';
import type { Note } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { plainPreview } from '@/lib/markdown-preview';

type Tab = 'page' | 'all';

interface Draft {
  /** Tells drafts apart before they have a server id. */
  key: number;
  /** null until the first save: a note is only created once something is typed. */
  id: string | null;
  title: string;
  body: string;
  /** What the body started as (a link to the topic, say), so an untouched draft is not saved. */
  starter: string;
}

/** What gets written: the draft plus the page and space it belongs to, so a write that happens later still lands in the right place. */
interface Snapshot extends Draft {
  spaceId: string;
  originType: string;
  originId?: string;
}

const SAVE_DELAY_MS = 700;
const ENTITY_PATH = { concept: 'concepts', goal: 'goals', project: 'projects' } as const;

/**
 * A notebook beside any page. Notes written here are remembered with the page
 * they were written on, so "This page" shows what you wrote next to it, and
 * "All" shows every note. They are ordinary notes: they also appear under
 * Notes, and [[Topic]] links work.
 */
export function NotesDock() {
  const { open, setOpen } = useDock();
  const pathname = usePathname();
  const { space } = useSpaces();
  const ctx = useMemo(() => pageContextFor(pathname), [pathname]);

  const [tab, setTab] = useState<Tab>('page');
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [entityTitle, setEntityTitle] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loadError, setLoadError] = useState(false);

  const draftRef = useRef<Draft | null>(null);
  draftRef.current = draft;
  const toast = useToast();
  const closeRef = useRef<HTMLButtonElement>(null);
  const keyCounter = useRef(0);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  /** Server ids of drafts created this session, so a second save of the same draft updates it instead of making another. */
  const createdIds = useRef(new Map<number, string>());

  // The name of the thing this page is about, so the panel can say "On Hydration".
  useEffect(() => {
    setEntityTitle(null);
    if (!ctx.entity || !ctx.originId) return;
    let cancelled = false;
    api
      .get<{ title: string }>(`/${ENTITY_PATH[ctx.entity]}/${ctx.originId}`)
      .then((r) => !cancelled && setEntityTitle(r.title))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [ctx.entity, ctx.originId]);

  const load = useCallback(async () => {
    if (!space) return;
    setLoadError(false);
    const filter = tab === 'page' ? `&originType=${encodeURIComponent(ctx.originType)}${ctx.originId ? `&originId=${ctx.originId}` : ''}` : '';
    try {
      setNotes(await api.get<Note[]>(`/notes?spaceId=${space.id}${filter}`));
    } catch {
      setLoadError(true);
    }
  }, [space, tab, ctx.originType, ctx.originId]);

  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // Below the `lg` breakpoint the panel covers the page like a drawer, so Escape dismisses it (it saves as you type).
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || isAnyDialogOpen()) return;
      if (window.matchMedia?.('(max-width: 1023px)').matches) setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  // One shared autosave: the first real content creates the note, later writes update it. Writes queue and never overlap.
  const autosave = useAutosave<Snapshot>({
    delay: SAVE_DELAY_MS,
    dirtyStatus: 'idle',
    save: async (d) => {
      const knownId = d.id ?? createdIds.current.get(d.key) ?? null;
      const hasContent = d.title.trim() !== '' || (d.body.trim() !== '' && d.body !== d.starter);
      if (!knownId && !hasContent) return false;
      if (!knownId) {
        const note = await api.post<Note>('/notes', {
          spaceId: d.spaceId,
          title: d.title,
          bodyMd: d.body,
          originType: d.originType,
          ...(d.originId ? { originId: d.originId } : {}),
        });
        createdIds.current.set(d.key, note.id);
        setDraft((current) => (current && current.key === d.key ? { ...current, id: note.id } : current));
      } else {
        await api.patch(`/notes/${knownId}`, { title: d.title, bodyMd: d.body });
      }
    },
  });
  const { flush, push, reset } = autosave;
  const save = autosave.status;

  function change(patch: Partial<Pick<Draft, 'title' | 'body'>>) {
    const current = draftRef.current;
    if (!current || !space) return;
    const next = { ...current, ...patch };
    setDraft(next);
    push({ ...next, spaceId: space.id, originType: ctx.originType, ...(ctx.originId ? { originId: ctx.originId } : {}) });
  }

  async function closeEditor() {
    await flush();
    setDraft(null);
    reset('idle');
    void load();
  }

  async function openNote(note: Note) {
    await flush();
    keyCounter.current += 1;
    setDraft({ key: keyCounter.current, id: note.id, title: note.title, body: note.bodyMd, starter: note.bodyMd });
    reset('saved');
  }

  async function startNew() {
    await flush();
    const starter = ctx.entity === 'concept' && entityTitle ? `[[${entityTitle}]]\n\n` : '';
    keyCounter.current += 1;
    setDraft({ key: keyCounter.current, id: null, title: '', body: starter, starter });
    reset('idle');
  }

  async function archive() {
    const d = draftRef.current;
    try {
      // A write may still be on its way: wait for it so we know the note's id before archiving it.
      await flush();
      const id = d?.id ?? (d ? createdIds.current.get(d.key) : undefined);
      if (id) await api.post(`/notes/${id}/archive`);
      setDraft(null);
      reset('idle');
      void load();
    } catch {
      toast.show({ message: 'Could not archive that note. It is still here; try again.', tone: 'error' });
    }
  }

  // The draft belongs to the page it was written on, so it closes with it. Anything unsaved is written first (the hook flushes on unmount too).
  useEffect(() => {
    void flush().then(() => {
      if (!draftRef.current) reset('idle');
    });
    setDraft(null);
    reset('idle');
  }, [ctx.originType, ctx.originId, flush, reset]);
  useEffect(() => {
    if (!open) void flush();
  }, [open, flush]);

  // On a small screen the panel is a drawer: move focus into it when it opens and give it back to whatever opened it when it closes.
  useEffect(() => {
    if (!open || !space) return;
    const small = window.matchMedia?.('(max-width: 1023px)').matches ?? false;
    if (!small) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [open, !!space]); // eslint-disable-line react-hooks/exhaustive-deps

  // Put the cursor after any starter text (the topic link), so typing continues below it.
  const editingKey = draft?.key;
  useEffect(() => {
    const el = bodyRef.current;
    if (el && editingKey !== undefined) el.setSelectionRange(el.value.length, el.value.length);
  }, [editingKey]);

  if (!open || !space) return null;

  const where = entityTitle ? entityTitle : ctx.label;

  return (
    <>
      <button type="button" aria-label="Close side notes" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-30 bg-fg/30 lg:hidden" />
      <aside
        aria-label="Side notes"
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] animate-fade-in flex-col border-l border-border bg-surface lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-[360px] lg:max-w-none lg:flex-shrink-0 lg:animate-none"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow">Side notes</p>
            <p className="mt-1 truncate text-sm font-medium text-fg">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-signal align-middle" aria-hidden />
              {where}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Close side notes" className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md text-muted-fg hover:bg-muted hover:text-fg focus-visible:outline focus-visible:outline-2">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </header>

        {draft ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between px-5 pt-3">
              <button type="button" onClick={closeEditor} className="min-h-[40px] text-sm text-muted-fg hover:text-fg">
                ← All notes
              </button>
              <span className="font-mono text-label uppercase tracking-wider text-muted-fg" role="status">
                {save === 'saving' ? 'Saving…' : save === 'saved' ? 'Saved' : save === 'error' ? 'Not saved' : ''}
              </span>
            </div>
            <input
              aria-label="Side note title"
              value={draft.title}
              onChange={(e) => change({ title: e.target.value })}
              placeholder="Title"
              className="mx-5 mt-3 border-0 border-b border-border bg-transparent pb-2 text-base font-medium text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none"
            />
            <textarea
              ref={bodyRef}
              aria-label="Side note"
              autoFocus
              value={draft.body}
              onChange={(e) => change({ body: e.target.value })}
              placeholder="Write here while you work. [[Topic name]] links this note to your map."
              className="mx-5 my-3 min-h-0 flex-1 resize-none border-0 bg-transparent text-sm leading-relaxed text-fg placeholder:text-muted-fg focus:outline-none"
            />
            {save === 'error' && (
              <p className="mx-5 mb-2 text-sm text-danger" role="alert">
                Could not save. Your text is still here.{' '}
                <button type="button" onClick={() => void autosave.retry()} className="min-h-[40px] font-medium underline">
                  Retry
                </button>
              </p>
            )}
            <footer className="flex items-center justify-between border-t border-border px-5 py-3">
              {draft.id ? (
                <Link href={`/notes/${draft.id}`} className="inline-flex min-h-[40px] items-center text-sm text-muted-fg hover:text-fg">
                  Open full note →
                </Link>
              ) : (
                <span />
              )}
              <Button variant="ghost" onClick={archive} className="min-h-[40px] text-sm">
                {draft.id ? 'Archive' : 'Discard'}
              </Button>
            </footer>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-between px-5 pt-3">
              <div className="flex gap-4" role="tablist" aria-label="Which notes">
                {(['page', 'all'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`min-h-[40px] border-b-2 text-sm transition-colors ${tab === t ? 'border-fg font-medium text-fg' : 'border-transparent text-muted-fg hover:text-fg'}`}
                  >
                    {t === 'page' ? 'This page' : 'All'}
                  </button>
                ))}
              </div>
              <Button onClick={startNew} className="min-h-[40px] px-3 text-sm">
                <Icon name="plus" className="mr-1 h-4 w-4" />
                New
              </Button>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
              {loadError ? (
                <p className="px-2 text-sm text-danger">Could not load notes. <button type="button" className="min-h-[40px] underline" onClick={load}>Try again</button></p>
              ) : notes === null ? (
                <p className="px-2 text-sm text-muted-fg">Loading…</p>
              ) : notes.length === 0 ? (
                <div className="dot-field mx-2 rounded-lg border border-border px-4 py-10 text-center">
                  <p className="text-sm font-medium text-fg">{tab === 'page' ? `Nothing written beside ${where} yet` : 'No notes yet'}</p>
                  <p className="mx-auto mt-1 max-w-[16rem] text-sm text-muted-fg">Press New and jot something down while you work. It is saved as you type.</p>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {notes.map((note) => (
                    <li key={note.id}>
                      <button type="button" onClick={() => openNote(note)} className="block min-h-[40px] w-full rounded-md px-2 py-2 text-left hover:bg-muted focus-visible:outline focus-visible:outline-2">
                        <span className="block truncate text-sm font-medium text-fg">{noteHeadline(note)}</span>
                        <span className="block truncate text-xs text-muted-fg">
                          {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          {note.title.trim() && note.bodyMd.trim() ? ` · ${plainPreview(note.bodyMd, 60)}` : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

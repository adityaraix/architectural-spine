'use client';

import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import type { Concept } from '@/types/api';
import { filterTopics } from './labels';

/** The topics of a space, loaded once, with an error and a way to try again. */
export function useTopics(spaceId: string | undefined) {
  const [topics, setTopics] = useState<Concept[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!spaceId) return;
    setError(null);
    try {
      setTopics(await api.get<Concept[]>(`/concepts?spaceId=${spaceId}`, { keepMs: 30_000 }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your topics.');
    }
  }, [spaceId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { topics, error, reload: load };
}

/**
 * A compact, searchable topic chooser: the chosen topics show as removable chips, and a search box (hidden until asked
 * for) lists matches. Use it where the full checkbox list of every topic would be too long.
 */
export function TopicPicker({
  spaceId,
  selected,
  onChange,
  label = 'Topics',
  addLabel = 'Add a topic',
  single = false,
  exclude = [],
}: {
  spaceId: string;
  selected: string[];
  onChange: (ids: string[]) => void;
  label?: string;
  addLabel?: string;
  /** Choosing a topic replaces the selection instead of adding to it. */
  single?: boolean;
  /** Topics that never appear in the results (already linked elsewhere). */
  exclude?: string[];
}) {
  const { topics, error, reload } = useTopics(spaceId);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const listId = useId();

  const byId = useMemo(() => new Map((topics ?? []).map((t) => [t.id, t])), [topics]);
  const matches = useMemo(() => filterTopics((topics ?? []).filter((t) => !selected.includes(t.id) && !exclude.includes(t.id)), query), [topics, selected, exclude, query]);

  function choose(id: string) {
    onChange(single ? [id] : [...selected, id]);
    setQuery('');
    if (single) setOpen(false);
  }

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}{' '}
          <button type="button" onClick={() => void reload()} className="min-h-[40px] underline">
            Try again
          </button>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {selected.map((id) => {
          const title = byId.get(id)?.title ?? 'A topic';
          return (
            <span key={id} className="inline-flex items-center rounded-md border border-border bg-surface pl-2.5 text-sm text-fg">
              {title}
              <button
                type="button"
                aria-label={`Remove ${title}`}
                onClick={() => onChange(selected.filter((x) => x !== id))}
                className="flex h-9 w-9 items-center justify-center text-muted-fg hover:text-danger focus-visible:outline focus-visible:outline-2"
              >
                <span aria-hidden>×</span>
              </button>
            </span>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={() => setOpen((v) => !v)}
          className="min-h-[40px] rounded-md border border-dashed border-border px-3 text-sm text-fg hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {open ? 'Done' : selected.length > 0 && single ? 'Change' : `+ ${addLabel}`}
        </button>
      </div>
      {open && (
        <div id={listId} className="space-y-1.5 rounded-md border border-border p-2">
          <input
            type="search"
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder="Search topics"
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
          />
          {topics === null && !error ? (
            <p className="px-1 text-sm text-muted-fg">Loading topics…</p>
          ) : matches.length === 0 ? (
            <p className="px-1 text-sm text-muted-fg">{topics && topics.length === 0 ? 'No topics yet in this space.' : 'No topic matches that.'}</p>
          ) : (
            <ul className="max-h-48 overflow-y-auto">
              {matches.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => choose(t.id)} className="block min-h-[40px] w-full rounded px-2 text-left text-sm text-fg hover:bg-muted focus-visible:outline focus-visible:outline-2">
                    {t.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

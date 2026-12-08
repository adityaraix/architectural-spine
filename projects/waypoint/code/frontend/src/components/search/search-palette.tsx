'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';
import { OPEN_SEARCH_EVENT } from '@/lib/events';
import type { SearchResult, SearchResultType } from '@/types/api';
import { Dialog } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';

const DEBOUNCE_MS = 250;

const TYPE_ROUTE: Partial<Record<SearchResultType, (id: string) => string>> = {
  concept: (id) => `/map/${id}`,
  note: (id) => `/notes/${id}`,
  project: (id) => `/projects/${id}`,
  resource: (id) => `/resources?focus=${id}`,
};

/** Global search (Cmd/Ctrl+K or `/`). A modal combobox: type, arrow through results, Enter opens. */
export function SearchPalette() {
  const router = useRouter();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    function handleOpenEvent() {
      setOpen(true);
    }
    window.addEventListener('keydown', handleKeydown);
    window.addEventListener(OPEN_SEARCH_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener(OPEN_SEARCH_EVENT, handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      requestId.current += 1; // ignore anything still in flight
      setQuery('');
      setResults([]);
      setFailed(false);
      setLoading(false);
    }
  }, [open]);

  // The first result is highlighted whenever the results change, so Enter opens it.
  useEffect(() => setActive(0), [results]);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    if (!query.trim()) {
      requestId.current += 1;
      setResults([]);
      setFailed(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setFailed(false);
    const mine = ++requestId.current;
    const timeout = setTimeout(() => {
      api
        .get<SearchResult[]>(`/search?q=${encodeURIComponent(query)}`)
        .then((found) => {
          if (mine === requestId.current) setResults(found);
        })
        .catch(() => {
          if (mine === requestId.current) {
            setResults([]);
            setFailed(true);
          }
        })
        .finally(() => {
          if (mine === requestId.current) setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [query]);

  function goTo(result: SearchResult) {
    const route = TYPE_ROUTE[result.type];
    if (route) {
      router.push(route(result.id));
      setOpen(false);
    }
  }

  function onInputKey(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (event.key === 'Enter' && results[active]) {
      event.preventDefault();
      goTo(results[active]);
    }
  }

  const hasQuery = query.trim().length > 0;
  const optionId = (i: number) => `${listId}-option-${i}`;
  const expanded = results.length > 0;
  const status = failed ? 'Search failed. Check your connection and try again.' : loading && results.length === 0 ? 'Searching…' : !loading && hasQuery && results.length === 0 ? 'Nothing found. Try fewer or different words.' : '';

  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Search" size="xl" placement="top" className="overflow-hidden">
      <div className="flex items-center gap-4 px-6 py-5">
        <Icon name="search" className="h-6 w-6 flex-shrink-0 text-muted-fg" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onInputKey}
          placeholder="Search topics, notes, projects…"
          aria-label="Search"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          className="glass-input min-w-0 flex-1 text-[22px] font-medium leading-tight tracking-tight text-fg placeholder:text-muted-fg/70"
        />
        <kbd className="glass-key flex-shrink-0 px-2 py-1 font-mono text-label uppercase tracking-wider text-muted-fg">esc</kbd>
      </div>

      <div ref={listRef} className={hasQuery || expanded ? 'max-h-[22rem] overflow-y-auto border-t border-[var(--glass-edge)] p-2.5' : 'hidden'}>
        <div id={listId} role="listbox" aria-label="Search results">
          {results.map((result, i) => {
            const routable = !!TYPE_ROUTE[result.type];
            return (
              <div
                key={`${result.type}:${result.id}`}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                aria-disabled={!routable || undefined}
                onMouseMove={() => setActive(i)}
                onClick={() => goTo(result)}
                className={`glass-row flex w-full items-center justify-between gap-4 rounded-2xl px-3.5 py-3 text-left transition-colors ${routable ? 'cursor-pointer' : 'cursor-default opacity-60'}`}
                data-active={i === active}
              >
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-fg">{result.title || 'Untitled'}</p>
                  {result.snippet && <p className="truncate text-small text-muted-fg">{result.snippet}</p>}
                </div>
                <span className="glass-key flex-shrink-0 px-2 py-0.5 font-mono text-micro uppercase tracking-wider text-muted-fg">{result.type}</span>
              </div>
            );
          })}
        </div>
        <p role="status" className={`px-3.5 py-3 text-sm ${failed ? 'text-danger' : 'text-muted-fg'} ${status ? '' : 'hidden'}`}>
          {status}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[var(--glass-edge)] px-6 py-2.5 font-mono text-micro uppercase tracking-wider text-muted-fg">
        <span>{hasQuery ? 'Topics · notes · projects · resources' : 'Type to search everything you have written'}</span>
        <span className="hidden items-center gap-3 sm:flex">
          <span>↑↓ choose</span>
          <span>↵ open</span>
        </span>
      </div>
    </Dialog>
  );
}

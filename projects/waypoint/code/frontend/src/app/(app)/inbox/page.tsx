'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import { materialKind } from '@/lib/study';
import type { InboxItem, ResourceKind } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Menu } from '@/components/ui/menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useConfirm } from '@/components/ui/confirm';
import { isAnyDialogOpen } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { ErrorState } from '@/components/common/error-state';
import { TopicPicker } from '@/components/learn/topic-picker';
import { RESOURCE_KIND_LABEL } from '@/components/learn/labels';
import { isLongCapture, loadSkipped, orderQueue, saveSkipped, suggestName } from '@/components/learn/inbox-helpers';

type Action = 'concept' | 'note' | 'resource' | 'project' | 'archive' | 'skip' | 'delete';

/** Number keys keep the same meaning as before: 1 topic, 2 note, 3 resource, 4 project, 5 archive, 6 not now. */
const KEYS: Array<{ key: string; action: Exclude<Action, 'delete'> }> = [
  { key: '1', action: 'concept' },
  { key: '2', action: 'note' },
  { key: '3', action: 'resource' },
  { key: '4', action: 'project' },
  { key: '5', action: 'archive' },
  { key: '6', action: 'skip' },
];

const RESOURCE_KIND_OPTIONS = Object.keys(RESOURCE_KIND_LABEL) as ResourceKind[];

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
}

function Key({ children }: { children: string }) {
  return (
    <kbd aria-hidden className="ml-1.5 rounded bg-muted px-1 text-micro text-muted-fg">
      {children}
    </kbd>
  );
}

/**
 * Triage, one item at a time: decide what each captured thought becomes (or let it go) and move on.
 * "Not now" moves an item to the back of the queue and remembers that on this device. Archive cannot be undone from
 * here: the API has no way to reopen an archived capture, so no Undo is offered.
 */
export default function InboxPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const { space } = useDefaultSpace();
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sortedAny, setSortedAny] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lastHref, setLastHref] = useState<string | undefined>(undefined);

  const [name, setName] = useState('');
  const [needsLinks, setNeedsLinks] = useState(false);
  const [conceptIds, setConceptIds] = useState<string[]>([]);
  const [kind, setKind] = useState<ResourceKind>('url');

  useEffect(() => {
    setSkipped(loadSkipped());
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const open = await api.get<InboxItem[]>('/inbox?status=open');
      setItems(open);
      // Forget skips for items that are gone, so the stored list stays small.
      setSkipped((current) => {
        const kept = current.filter((id) => open.some((i) => i.id === id));
        if (kept.length !== current.length) saveSkipped(kept);
        return kept.length === current.length ? current : kept;
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your inbox.');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const queue = useMemo(() => orderQueue(items ?? [], skipped), [items, skipped]);
  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    setName(suggestName(current.body));
    setNeedsLinks(false);
    setConceptIds([]);
    setKind(current.url ? materialKind(current.url) : 'other');
    setActionError(null);
    setExpanded(false);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = useCallback(
    async (action: Action) => {
      if (!current || busy) return;
      const title = name.trim() || suggestName(current.body) || 'Untitled';
      setActionError(null);

      if (action === 'skip') {
        if (queue.length > 1) {
          const next = [...skipped.filter((id) => id !== current.id), current.id];
          setSkipped(next);
          saveSkipped(next);
        } else {
          toast.show({ message: 'This is the only item left, so it stays here.' });
        }
        return;
      }
      if (action === 'resource' && !needsLinks) {
        setNeedsLinks(true);
        return;
      }
      if ((action === 'concept' || action === 'project') && !space) {
        setActionError('Set up your space first.');
        return;
      }
      if (action === 'resource' && conceptIds.length === 0) {
        setActionError('Pick at least one topic this resource helps with.');
        return;
      }

      setBusy(true);
      try {
        const base = `/inbox/${current.id}`;
        if (action === 'concept') {
          const c = await api.post<{ id: string }>(`${base}/convert-to-concept`, { spaceId: space!.id, title, kind: 'concept' });
          toast.show({ message: `Added topic “${title}”.`, tone: 'success' });
          setLastHref(`/map/${c.id}`);
        } else if (action === 'note') {
          const n = await api.post<{ id: string }>(`${base}/convert-to-note`, { spaceId: space?.id, title });
          toast.show({ message: 'Saved as a note.', tone: 'success' });
          setLastHref(`/notes/${n.id}`);
        } else if (action === 'resource') {
          await api.post(`${base}/convert-to-resource`, { spaceId: space!.id, title, kind, conceptIds });
          toast.show({ message: `Saved “${title}” as a resource.`, tone: 'success' });
          setLastHref('/resources');
        } else if (action === 'project') {
          const p = await api.post<{ id: string }>(`${base}/convert-to-project`, { spaceId: space!.id, title });
          toast.show({ message: `Started the project “${title}”.`, tone: 'success' });
          setLastHref(`/projects/${p.id}`);
        } else if (action === 'archive') {
          await api.post(`${base}/archive`);
          toast.show({ message: 'Archived. It is out of your inbox.' });
          setLastHref(undefined);
        } else {
          if (!(await confirm({ title: 'Delete this capture?', message: 'It is removed permanently.', tone: 'danger', confirmLabel: 'Delete' }))) return;
          await api.delete(base);
          toast.show({ message: 'Deleted.' });
          setLastHref(undefined);
        }
        setSortedAny(true);
        await refresh();
      } catch (err) {
        const message = err instanceof ApiError ? err.message : 'That did not work. Try again.';
        setActionError(message);
        toast.show({ message, tone: 'error' });
      } finally {
        setBusy(false);
      }
    },
    [current, busy, name, needsLinks, conceptIds, kind, queue.length, skipped, space, refresh, confirm, toast],
  );

  // Number keys 1-6, only when not typing (the global shortcuts own the letters).
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (isAnyDialogOpen() || isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      const match = KEYS.find((k) => k.key === event.key);
      if (match) {
        event.preventDefault();
        void run(match.action);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const long = current ? isLongCapture(current.body) : false;

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="text-title leading-none text-fg">Inbox</h1>
        {items && items.length > 0 && <span className="text-sm text-muted-fg">{items.length} to sort</span>}
      </div>
      <p className="-mt-3 text-sm text-muted-fg">
        Quick thoughts you captured. Sort them one at a time: make one a topic or a note, or choose Not now. Number keys 1 to 6 work too.
      </p>

      {lastHref && (
        <p className="text-sm text-success" role="status">
          Done.{' '}
          <Link href={lastHref} className="inline-flex min-h-[40px] items-center underline">
            View what you made
          </Link>
        </p>
      )}

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : items === null ? (
        <Skeleton className="h-24 w-full" />
      ) : !current ? (
        <EmptyState
          icon="inbox"
          title={sortedAny ? 'All sorted' : 'Nothing waiting'}
          hint={sortedAny ? 'Your inbox is empty. Nice.' : 'Press c anywhere when something sparks your curiosity, and it lands here to be sorted later.'}
          action={
            <Link href="/today" className="inline-flex min-h-[40px] items-center rounded-md bg-muted px-4 text-sm font-medium text-fg hover:bg-border">
              Back to Today
            </Link>
          }
        />
      ) : (
        <>
          <Card className="space-y-4">
            <div>
              <p className={`whitespace-pre-wrap break-words text-fg ${long && !expanded ? 'line-clamp-6' : ''}`}>{current.body}</p>
              {long && (
                <button type="button" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} className="mt-1 min-h-[40px] text-sm text-fg underline underline-offset-4">
                  {expanded ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>
            {current.url && (
              <a href={current.url} target="_blank" rel="noopener noreferrer" className="block break-all text-sm text-fg underline decoration-border underline-offset-4 hover:decoration-fg">
                {current.url}
              </a>
            )}

            <Input label="Give it a name (for a topic, project or resource)" value={name} onChange={(e) => setName(e.target.value)} />

            {needsLinks && space && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-fg">Which topics does this resource help with? (at least one)</p>
                <TopicPicker spaceId={space.id} selected={conceptIds} onChange={setConceptIds} label="topics" />
                <div className="space-y-1.5">
                  <label htmlFor="inbox-resource-kind" className="block text-small font-medium text-fg">
                    What kind is it?
                  </label>
                  <select
                    id="inbox-resource-kind"
                    value={kind}
                    onChange={(e) => setKind(e.target.value as ResourceKind)}
                    className="min-h-[40px] rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
                  >
                    {RESOURCE_KIND_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {RESOURCE_KIND_LABEL[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button className="min-h-[40px]" onClick={() => run('resource')} disabled={busy || conceptIds.length === 0}>
                    Save resource
                  </Button>
                  <Button className="min-h-[40px]" variant="ghost" onClick={() => setNeedsLinks(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {actionError && (
              <p className="text-sm text-danger" role="alert">
                {actionError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button className="min-h-[44px]" onClick={() => run('concept')} disabled={busy} aria-keyshortcuts="1">
                Topic
                <Key>1</Key>
              </Button>
              <Button className="min-h-[44px]" variant="secondary" onClick={() => run('note')} disabled={busy} aria-keyshortcuts="2">
                Note
                <Key>2</Key>
              </Button>
              <Button className="min-h-[44px]" variant="secondary" onClick={() => run('skip')} disabled={busy} aria-keyshortcuts="6">
                Not now
                <Key>6</Key>
              </Button>
              <Button className="min-h-[44px]" variant="ghost" onClick={() => run('archive')} disabled={busy} aria-keyshortcuts="5">
                Archive
                <Key>5</Key>
              </Button>
              <Menu
                label="More"
                align="right"
                className="sm:ml-auto"
                items={[
                  { label: 'Resource', description: 'Save as a book, video or link. Key 3', onSelect: () => void run('resource') },
                  { label: 'Project', description: 'Start a project from it. Key 4', onSelect: () => void run('project') },
                  { label: 'Find topics (AI)', description: 'Let AI suggest topics in it', href: `/map/extract?inbox=${current.id}` },
                  { label: 'Delete', description: 'Remove it for good', onSelect: () => void run('delete') },
                ]}
              />
            </div>
            <p className="text-caption text-muted-fg">Not now keeps it in the inbox for later. Archive takes it out and cannot be undone here.</p>
          </Card>

          {queue.length > 1 && (
            <div className="space-y-1">
              <h2 className="eyebrow">Up next</h2>
              <ul className="space-y-1">
                {queue.slice(1, 6).map((item) => (
                  <li key={item.id} className="truncate text-sm text-muted-fg">
                    {suggestName(item.body) || item.body.slice(0, 60)}
                  </li>
                ))}
                {queue.length > 6 && <li className="text-sm text-muted-fg">and {queue.length - 6} more</li>}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

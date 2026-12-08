'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api-client';
import { useDefaultSpace } from '@/lib/use-default-space';
import type { Feeling, MetadataValue, PracticeSession, SessionKind } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { TopicPicker } from '@/components/learn/topic-picker';
import { SESSION_KIND_LABEL } from '@/components/learn/labels';
import { describeTotals, editLabel, filterSessions, sessionTotals } from '@/components/learn/history-helpers';
import { DynamicFields } from '@/components/common/dynamic-fields';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useConfirm } from '@/components/ui/confirm';

const PAGE = 30;
const KINDS: SessionKind[] = ['learn', 'practice', 'explore', 'create', 'review', 'analyze', 'experiment', 'apply'];
const FEELINGS: Feeling[] = ['easy', 'ok', 'hard'];

/** ISO instant -> the value a datetime-local input wants, in the browser's time zone. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

/** Every session you have logged, newest first. This is where a wrong duration or date gets corrected. */
export default function HistoryPage() {
  const { space, loading: spaceLoading } = useDefaultSpace();
  const [sessions, setSessions] = useState<PracticeSession[] | null>(null);
  const [more, setMore] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [kind, setKind] = useState<SessionKind | 'all'>('all');
  const [query, setQuery] = useState('');

  const load = useCallback(
    async (before?: string) => {
      if (!space) return;
      if (before) {
        setLoadingMore(true);
        setMoreError(null);
      } else {
        setError(null);
      }
      try {
        const rows = await api.get<PracticeSession[]>(`/sessions?spaceId=${space.id}&limit=${PAGE}${before ? `&before=${encodeURIComponent(before)}` : ''}`);
        setSessions((current) => (before ? [...(current ?? []), ...rows] : rows));
        setMore(rows.length === PAGE);
      } catch (err) {
        // A failed "older" page keeps everything already loaded and shows the problem beside the button.
        const message = err instanceof ApiError ? err.message : before ? 'Could not load older sessions.' : 'Could not load your history.';
        if (before) setMoreError(message);
        else setError(message);
      } finally {
        setLoadingMore(false);
      }
    },
    [space],
  );

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => filterSessions(sessions ?? [], { kind, query }), [sessions, kind, query]);
  const kindsPresent = useMemo(() => KINDS.filter((k) => (sessions ?? []).some((s) => s.kind === k)), [sessions]);

  if (spaceLoading) return <PageSkeleton />;
  if (error && !sessions) return <ErrorState message={error} onRetry={() => load()} />;
  if (!sessions || !space) return <PageSkeleton />;

  const groups: Array<{ label: string; items: PracticeSession[] }> = [];
  for (const session of visible) {
    const label = dayLabel(session.occurredAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(session);
    else groups.push({ label, items: [session] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-title leading-none text-fg">History</h1>
        <p className="text-sm text-muted-fg">Everything you have logged. Fix a mistake by editing it; suggestions update to match.</p>
      </div>

      {sessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Input type="search" aria-label="Search your history" placeholder="Search by topic or note" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by kind">
            {(['all', ...kindsPresent] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`min-h-[40px] rounded-md px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${kind === k ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
              >
                {k === 'all' ? 'All' : SESSION_KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-fg" role="status">
            {describeTotals(sessionTotals(visible))}
            {more ? ' in what is loaded so far' : ''}
            {visible.length !== sessions.length ? ` (of ${sessions.length} loaded)` : ''}
          </p>
        </div>
      )}

      {sessions.length === 0 ? (
        <EmptyState icon="clock" title="Nothing logged yet" hint="Every time you finish a suggestion on Today, or log a session from a project, it shows up here. You can fix a mistake by editing it." />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search"
          title="No sessions match"
          hint={more ? 'Nothing loaded so far fits. Clear the filters, or load older sessions below.' : 'Nothing fits that search. Clear the filters to see everything.'}
          action={
            <Button variant="secondary" className="min-h-[40px]" onClick={() => { setKind('all'); setQuery(''); }}>
              Clear filters
            </Button>
          }
        />
      ) : (
        groups.map((group) => (
          <section key={group.label} className="space-y-2">
            <h2 className="eyebrow">{group.label}</h2>
            <ul className="space-y-2">
              {group.items.map((session) => (
                <li key={session.id}>
                  {editing === session.id ? (
                    <SessionEditor
                      session={session}
                      spaceId={space.id}
                      fields={space.settings.sessionFields ?? []}
                      onCancel={() => setEditing(null)}
                      onSaved={(updated) => {
                        setSessions((cur) => (cur ?? []).map((s) => (s.id === updated.id ? updated : s)));
                        setEditing(null);
                      }}
                      onDeleted={() => {
                        setSessions((cur) => (cur ?? []).filter((s) => s.id !== session.id));
                        setEditing(null);
                      }}
                    />
                  ) : (
                    <Card className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="accent">{SESSION_KIND_LABEL[session.kind]}</Badge>
                          <span className="text-sm font-medium text-fg">{session.minutes} min</span>
                          {session.feeling && <Badge>{session.feeling}</Badge>}
                          <span className="text-xs text-muted-fg">{new Date(session.occurredAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
                        </div>
                        {(session.sessionConcepts?.length ?? 0) > 0 && (
                          <p className="text-sm text-muted-fg">
                            {session.sessionConcepts!.map((sc, i) => (
                              <span key={sc.conceptId}>
                                {i > 0 && ', '}
                                <Link href={`/map/${sc.conceptId}`} className="hover:text-fg hover:underline">
                                  {sc.concept.title}
                                </Link>
                              </span>
                            ))}
                          </p>
                        )}
                        {session.note && <p className="text-sm text-fg">{session.note}</p>}
                        {Object.keys(session.metadata ?? {}).length > 0 && (
                          <p className="text-xs text-muted-fg">
                            {Object.entries(session.metadata).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ')}
                          </p>
                        )}
                      </div>
                      <Button variant="ghost" className="min-h-[40px] px-3 text-xs" onClick={() => setEditing(session.id)} aria-label={editLabel(session)}>
                        Edit
                      </Button>
                    </Card>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {more && (
        <div className="space-y-2">
          <Button variant="secondary" className="min-h-[44px]" disabled={loadingMore} onClick={() => load(sessions[sessions.length - 1].occurredAt)}>
            {loadingMore ? 'Loading older sessions…' : 'Show older'}
          </Button>
          {moreError && (
            <p className="text-sm text-danger" role="alert">
              {moreError} What you have loaded is still above. Press Show older to try again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function SessionEditor({
  session,
  spaceId,
  fields,
  onSaved,
  onCancel,
  onDeleted,
}: {
  session: PracticeSession;
  spaceId: string;
  fields: Array<{ key: string; label: string; type: 'number' | 'text' }>;
  onSaved: (session: PracticeSession) => void;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const confirm = useConfirm();
  const [kind, setKind] = useState(session.kind);
  const [minutes, setMinutes] = useState(String(session.minutes));
  const [feeling, setFeeling] = useState<Feeling | null>(session.feeling);
  const [note, setNote] = useState(session.note ?? '');
  const [when, setWhen] = useState(toLocalInput(session.occurredAt));
  const [conceptIds, setConceptIds] = useState((session.sessionConcepts ?? []).map((sc) => sc.conceptId));
  const [metadata, setMetadata] = useState<Record<string, MetadataValue>>(session.metadata ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mins = Number(minutes);
  const valid = Number.isInteger(mins) && mins >= 1 && mins <= 600 && when !== '';

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onSaved(
        await api.patch<PracticeSession>(`/sessions/${session.id}`, {
          kind,
          minutes: mins,
          feeling,
          note: note.trim() || null,
          occurredAt: new Date(when).toISOString(),
          conceptIds,
          metadata,
        }),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!(await confirm({ title: 'Delete this session?', message: 'Your suggestions will update to match.', tone: 'danger', confirmLabel: 'Delete session' }))) return;
    setBusy(true);
    try {
      await api.delete(`/sessions/${session.id}`);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete.');
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3 border-accent">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor={`kind-${session.id}`} className="block text-sm font-medium text-fg">
            Kind
          </label>
          <select id={`kind-${session.id}`} value={kind} onChange={(e) => setKind(e.target.value as SessionKind)} className="min-h-[44px] w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg">
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {SESSION_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
        <Input label="Minutes" type="number" min={1} max={600} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        <Input label="When" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-fg">How it felt</span>
        {FEELINGS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={feeling === f}
            onClick={() => setFeeling(feeling === f ? null : f)}
            className={`min-h-[40px] rounded-md px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${feeling === f ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`note-${session.id}`} className="block text-sm font-medium text-fg">
          Note
        </label>
        <textarea id={`note-${session.id}`} value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} className="w-full rounded-md border border-border bg-surface p-2 text-sm text-fg focus:border-accent focus:outline-none" />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-fg">Topics</p>
        <TopicPicker spaceId={spaceId} selected={conceptIds} onChange={setConceptIds} label="topics" />
      </div>

      {fields.length > 0 && <DynamicFields fields={fields} values={metadata} onChange={setMetadata} />}

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={save} disabled={busy || !valid}>
          {busy ? 'Saving...' : 'Save'}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="ghost" className="ml-auto text-danger" onClick={remove} disabled={busy}>
          Delete
        </Button>
      </div>
    </Card>
  );
}

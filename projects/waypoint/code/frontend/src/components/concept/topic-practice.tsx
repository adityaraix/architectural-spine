'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { describeSession, relativeDay } from '@/lib/home';
import type { ConceptDetail, PracticeSession, Project, ProjectDetail, SessionField } from '@/types/api';
import { SessionLogForm, type SessionPrefill } from '@/components/common/session-log-form';
import { PracticeIdeas } from './practice-ideas';

/** Every logged session that involved this topic, newest first. Editing and deleting are in History. */
function TopicHistory({ concept }: { concept: ConceptDetail }) {
  const [sessions, setSessions] = useState<PracticeSession[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .get<PracticeSession[]>(`/sessions?conceptId=${concept.id}&limit=50`)
      .then((rows) => !cancelled && setSessions(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // a new session changes the total, which is the cue to reload
  }, [concept.id, concept.facts.totalSessions]);

  return (
    <section aria-labelledby="topic-history-heading" className="space-y-3">
      <h2 id="topic-history-heading" className="eyebrow">
        What you have done
      </h2>
      {failed ? (
        <p className="text-sm text-danger" role="alert">
          Could not load the history. Reopen the tab to try again.
        </p>
      ) : !sessions ? (
        <p className="text-sm text-muted-fg">Loading…</p>
      ) : sessions.length === 0 ? (
        <div className="dot-field rounded-lg border border-border px-5 py-8 text-center">
          <p className="text-sm font-medium text-fg">Nothing logged for this topic yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-fg">Log a session above, or finish a suggestion on Today.</p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
            {sessions.map((s) => {
              const line = describeSession({ ...s, sessionConcepts: undefined });
              return (
                <li key={s.id} className="flex items-start justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-fg">
                      {line.verb.replace(/ with$/, '')} · {s.minutes} min {s.feeling && <span className="font-normal text-muted-fg">· {s.feeling}</span>}
                    </p>
                    {s.note && <p className="mt-0.5 text-sm text-muted-fg">{s.note}</p>}
                  </div>
                  <span className="flex-shrink-0 font-mono text-label uppercase tracking-wider text-muted-fg">{relativeDay(s.occurredAt)}</span>
                </li>
              );
            })}
          </ul>
          <Link href="/history" className="text-sm text-muted-fg hover:text-fg">
            Edit or delete sessions in History →
          </Link>
        </>
      )}
    </section>
  );
}

/** Projects that use or build on this topic. Read from each active project's own links (no separate record is kept). */
function RelatedProjects({ concept }: { concept: ConceptDetail }) {
  const [projects, setProjects] = useState<Project[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await api.get<Project[]>(`/projects?spaceId=${concept.spaceId}`, { keepMs: 30_000 });
        const live = list.filter((p) => p.status === 'active' || p.status === 'idea' || p.status === 'paused').slice(0, 12);
        const details = await Promise.all(live.map((p) => api.get<ProjectDetail>(`/projects/${p.id}`, { keepMs: 30_000 }).catch(() => null)));
        const linked = details.filter((d): d is ProjectDetail => !!d && d.projectConcepts.some((pc) => pc.conceptId === concept.id));
        if (!cancelled) setProjects(linked);
      } catch {
        if (!cancelled) setProjects([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [concept.id, concept.spaceId]);

  if (!projects || projects.length === 0) return null;
  return (
    <section aria-labelledby="related-projects-heading" className="space-y-3">
      <h2 id="related-projects-heading" className="eyebrow">
        Projects that use this
      </h2>
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {projects.map((p) => (
          <li key={p.id}>
            <Link href={`/projects/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted">
              <span className="min-w-0 truncate font-medium text-fg">{p.title}</span>
              <span className="flex-shrink-0 font-mono text-label uppercase tracking-wider text-muted-fg">{p.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Put it into practice: log what you did, get ideas for what to do next, see what you have done and which projects use it. */
export function TopicPractice({ concept, sessionFields, onChanged }: { concept: ConceptDetail; sessionFields?: SessionField[]; onChanged: () => void }) {
  const [prefill, setPrefill] = useState<SessionPrefill | undefined>(undefined);
  return (
    <div className="space-y-8">
      <SessionLogForm spaceId={concept.spaceId} title={`I just did something with ${concept.title}`} conceptIds={[concept.id]} sessionFields={sessionFields} prefill={prefill} onLogged={onChanged} />
      <PracticeIdeas concept={concept} onUse={(idea) => setPrefill({ ...idea })} />
      <TopicHistory concept={concept} />
      <RelatedProjects concept={concept} />
      <p className="text-sm text-muted-fg">
        You do not have to plan practice. When this topic is due, <Link href="/today" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">Today</Link> suggests it. For a timed session, use the{' '}
        <Link href="/tools" className="text-fg underline decoration-border underline-offset-4 hover:decoration-fg">practice timer</Link>.
      </p>
    </div>
  );
}

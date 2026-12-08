'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { factItems } from '@/lib/concept-facts';
import { TOPIC_TABS, TOPIC_TAB_LABEL, tabFromHash, type TopicTab } from '@/lib/topic-tabs';
import { useSpaces } from '@/lib/space-context';
import type { Concept, ConceptDetail, ConceptStatus } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { ErrorState } from '@/components/common/error-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useIndicator } from '@/lib/use-indicator';
import { TopicLearn } from '@/components/concept/topic-learn';
import { TopicPractice } from '@/components/concept/topic-practice';
import { TopicKnowledge } from '@/components/concept/topic-knowledge';
import { finishTravel } from '@/lib/travel';
import { openAskPanel } from '@/lib/events';
import { Icon } from '@/components/ui/icon';

const STATUSES: Array<{ value: ConceptStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'exploring', label: 'Exploring' },
  { value: 'practicing', label: 'Practising' },
  { value: 'comfortable', label: 'Comfortable' },
];

/**
 * A topic in three areas: Learn (understand it), Practice (do it, log it, see what you did) and Knowledge (notes,
 * connections, where it sits). The area is kept in the address (#practice), so a link can point straight at it, and
 * Back moves between areas.
 */
export default function ConceptPage() {
  const params = useParams<{ conceptId: string }>();
  const { spaces } = useSpaces();
  const toast = useToast();
  const [concept, setConcept] = useState<ConceptDetail | null>(null);
  const [spaceConcepts, setSpaceConcepts] = useState<Concept[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTabState] = useState<TopicTab>('learn');
  const indicator = useIndicator(tab);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setTabState(tabFromHash(window.location.hash));
    // Back/Forward and a hand-edited #area move between areas too.
    const onHash = () => setTabState(tabFromHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [params.conceptId]);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get<ConceptDetail>(`/concepts/${params.conceptId}`);
      setConcept(data);
      setSpaceConcepts(await api.get<Concept[]>(`/concepts?spaceId=${data.spaceId}`, { keepMs: 30_000 }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this topic.');
    }
  }, [params.conceptId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Tells a travel animation in progress that the new topic is on screen, so it can play.
  useEffect(() => {
    if ((concept && concept.id === params.conceptId) || error) finishTravel();
  }, [concept, error, params.conceptId]);

  function setTab(next: TopicTab) {
    if (next === tab) return;
    setTabState(next);
    // A history entry per area, so Back steps to the previous area rather than leaving the topic.
    window.history.pushState(null, '', `#${next}`);
    // Notes can be written in the side panel while this page is open, so look again when you open Knowledge.
    if (next === 'knowledge') refresh();
  }

  function onTabKey(event: React.KeyboardEvent, index: number) {
    const last = TOPIC_TABS.length - 1;
    const target = event.key === 'ArrowRight' ? (index + 1) % TOPIC_TABS.length : event.key === 'ArrowLeft' ? (index - 1 + TOPIC_TABS.length) % TOPIC_TABS.length : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (target === null) return;
    event.preventDefault();
    setTab(TOPIC_TABS[target]);
    tabRefs.current[TOPIC_TABS[target]]?.focus();
  }

  const refs = useMemo(() => spaceConcepts.map((c) => ({ id: c.id, title: c.title })), [spaceConcepts]);
  const sessionFields = spaces.find((s) => s.id === concept?.spaceId)?.settings.sessionFields;

  async function setStatus(status: ConceptStatus) {
    if (!concept) return;
    try {
      await api.patch(`/concepts/${concept.id}`, { status });
      refresh();
    } catch (err) {
      toast.show({ message: err instanceof ApiError ? err.message : 'Could not change that. Try again.', tone: 'error' });
    }
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;
  if (!concept) return <PageSkeleton />;

  const facts = factItems(concept.facts);
  const counts: Partial<Record<TopicTab, number>> = { practice: concept.facts.totalSessions, knowledge: concept.notes.length };

  return (
    <div className="relative space-y-6">
      <div aria-hidden className="travel-bg dot-field pointer-events-none absolute inset-x-0 -top-6 h-56 opacity-60 [mask-image:linear-gradient(#000,transparent)]" />
      <header className="travel-head relative space-y-3">
        <Link href="/map" className="inline-flex min-h-[32px] items-center text-sm text-muted-fg hover:text-fg">
          ← Topics
        </Link>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-fg sm:text-title">{concept.title}</h1>
            <Badge>{concept.kind}</Badge>
          </div>
          {concept.summary && <p className="line-clamp-2 max-w-prose text-muted-fg">{concept.summary}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2">
            <label htmlFor="topic-status" className="text-caption text-muted-fg">
              How far along
            </label>
            <select id="topic-status" value={concept.status ?? 'new'} onChange={(e) => setStatus(e.target.value as ConceptStatus)} className="h-9 rounded-md px-2.5 text-sm">
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => openAskPanel()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-border px-3 text-sm text-fg transition-colors hover:border-fg/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Icon name="ask" className="h-4 w-4 text-muted-fg" />
            Ask AI
          </button>
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-caption" aria-label="What you have done with this topic">
            {facts.map((f) => (
              <div key={f.label} className="flex gap-1.5">
                <dt className="text-muted-fg">{f.label}</dt>
                <dd className="font-medium text-fg">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="travel-body relative space-y-6">
        <div role="tablist" aria-label="Topic areas" ref={indicator.container as React.RefObject<HTMLDivElement>} className="relative -mx-1 flex gap-7 overflow-x-auto border-b border-border px-1">
          {TOPIC_TABS.map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[t] = el;
                indicator.register(t)(el);
              }}
              type="button"
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls="topic-panel"
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`min-h-[44px] whitespace-nowrap pb-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 ${tab === t ? 'font-medium text-fg' : 'text-muted-fg hover:text-fg'}`}
            >
              {TOPIC_TAB_LABEL[t]}
              {counts[t] ? <span className="ml-1.5 font-mono text-label text-muted-fg">{counts[t]}</span> : null}
            </button>
          ))}
          {indicator.box && <span aria-hidden className="absolute bottom-0 h-0.5 bg-fg transition-[left,width] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)]" style={{ left: indicator.box.left, width: indicator.box.width }} />}
        </div>

        <div key={tab} role="tabpanel" id="topic-panel" aria-labelledby={`tab-${tab}`} className="animate-fade-in">
          {tab === 'learn' && <TopicLearn concept={concept} concepts={refs} onChanged={refresh} />}
          {tab === 'practice' && <TopicPractice concept={concept} sessionFields={sessionFields} onChanged={refresh} />}
          {tab === 'knowledge' && <TopicKnowledge concept={concept} spaceConcepts={spaceConcepts} onChanged={refresh} />}
        </div>
      </div>
    </div>
  );
}

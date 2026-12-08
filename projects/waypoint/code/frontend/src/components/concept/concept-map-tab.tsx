'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/lib/api-client';
import { chainOf, layoutMap, NODE_H, NODE_W, type MapLink } from '@/lib/graph-layout';
import type { Concept, ConceptDetail } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTravel } from '@/lib/travel';
import { ConceptExpand } from './concept-expand';

type Direction = 'needs' | 'leads' | 'related';

/**
 * This topic and what it sits among: everything it depends on, on the left,
 * and everything that depends on it, on the right. Select another topic to go
 * there. Below it, a small form to connect this topic to another.
 */
export function ConceptMapTab({ concept, spaceConcepts, onChanged, compact = false }: { concept: ConceptDetail; spaceConcepts: Concept[]; onChanged: () => void; compact?: boolean }) {
  const { go } = useTravel();
  const [links, setLinks] = useState<MapLink[] | null>(null);
  const [failed, setFailed] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setLinks(await api.get<MapLink[]>(`/concept-links?spaceId=${concept.spaceId}`, { keepMs: 30_000 }));
    } catch {
      setFailed(true);
    }
  }, [concept.spaceId]);

  useEffect(() => {
    load();
  }, [load, concept.outgoing.length, concept.incoming.length]);

  const view = useMemo(() => {
    if (!links) return null;
    const full = layoutMap(spaceConcepts, links);
    const chain = chainOf(concept.id, full.edges);
    const related = new Set(full.edges.filter((e) => e.type === 'related_to' && (e.from === concept.id || e.to === concept.id)).flatMap((e) => [e.from, e.to]));
    const keep = new Set([concept.id, ...chain.needs, ...chain.unlocks, ...related]);
    // Only draw the neighbourhood: the picture of the whole space lives on the Map page.
    const layout = layoutMap(spaceConcepts.filter((c) => keep.has(c.id)), links.filter((l) => keep.has(l.fromConceptId) && keep.has(l.toConceptId)));
    return { layout, hasLinks: keep.size > 1, needs: chain.needs };
  }, [links, spaceConcepts, concept.id]);

  // Draw at a readable size and scroll to this topic, instead of shrinking a wide picture until the text is tiny.
  const here = view?.layout.nodes.find((n) => n.id === concept.id);
  useEffect(() => {
    const el = scroller.current;
    if (el && here) el.scrollLeft = Math.max(0, here.x + NODE_W / 2 - el.clientWidth / 2);
  }, [here, view?.layout.width]);

  if (failed) return <p className="text-sm text-danger">Could not draw this topic’s connections.</p>;
  if (!view) return <Skeleton className="h-48 w-full" />;

  const byId = new Map(view.layout.nodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-6">
      {!view.hasLinks ? (
        <div className="dot-field rounded-lg border border-border px-5 py-10 text-center">
          <p className="text-sm font-medium text-fg">No connections yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-fg">Say what this topic needs first, or what it leads to, and it shows up here with everything around it.</p>
        </div>
      ) : (
        <div ref={scroller} className="dot-field overflow-x-auto rounded-lg border border-border bg-surface">
          <svg viewBox={`0 0 ${view.layout.width} ${view.layout.height}`} width={view.layout.width} height={view.layout.height} role="group" aria-label={`${concept.title} and the topics around it. What it needs first is on the left.`} className="mx-auto block max-w-none">
            <defs>
              <marker id="n-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 10 5 0 10z" fill="var(--color-muted-fg)" />
              </marker>
            </defs>
            {view.layout.edges.map((e) => {
              const from = byId.get(e.from);
              const to = byId.get(e.to);
              if (!from || !to) return null;
              const [a, b] = e.type === 'builds_on' ? [to, from] : from.x <= to.x ? [from, to] : [to, from];
              const x1 = a.x + NODE_W;
              const y1 = a.y + NODE_H / 2;
              const x2 = b.x;
              const y2 = b.y + NODE_H / 2;
              const mid = Math.max(24, Math.abs(x2 - x1) / 2);
              return (
                <path key={e.id} d={`M${x1} ${y1} C${x1 + mid} ${y1} ${x2 - mid} ${y2} ${x2} ${y2}`} fill="none" stroke="var(--color-muted-fg)" strokeWidth={1.3} strokeDasharray={e.type === 'related_to' ? '3 4' : undefined} markerEnd={e.type === 'builds_on' ? 'url(#n-arrow)' : undefined} opacity={0.7} />
              );
            })}
            {view.layout.nodes.map((n) => {
              const here = n.id === concept.id;
              return (
                <g
                  key={n.id}
                  role="link"
                  tabIndex={0}
                  aria-label={here ? `${n.title} (this topic)` : `Open ${n.title}`}
                  onClick={() => !here && go(`/map/${n.id}${window.location.hash}`, view.needs.has(n.id) ? 'back' : 'next')}
                  onKeyDown={(ev) => {
                    if ((ev.key === 'Enter' || ev.key === ' ') && !here) go(`/map/${n.id}${window.location.hash}`, view.needs.has(n.id) ? 'back' : 'next');
                  }}
                  className={`${here ? '' : 'cursor-pointer'} outline-none [&:focus-visible>rect]:stroke-[var(--color-fg)] [&:focus-visible>rect]:stroke-2`}
                >
                  <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx={10} fill={here ? 'var(--color-fg)' : 'var(--color-surface)'} stroke={here ? 'var(--color-fg)' : 'var(--color-border)'} strokeWidth={1.2} />
                  <text x={n.x + 14} y={n.y + NODE_H / 2} dominantBaseline="central" fill={here ? 'var(--color-bg)' : 'var(--color-fg)'} className="text-small font-medium">
                    {n.title.length > 24 ? `${n.title.slice(0, 23)}…` : n.title}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {!compact && <ConceptExpand concept={concept} onChanged={onChanged} />}

      {!compact && <ConnectionAdder concept={concept} spaceConcepts={spaceConcepts} onAdded={onChanged} />}
    </div>
  );
}

export function ConnectionAdder({ concept, spaceConcepts, onAdded }: { concept: ConceptDetail; spaceConcepts: Concept[]; onAdded: () => void }) {
  const [direction, setDirection] = useState<Direction>('needs');
  const [otherId, setOtherId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = spaceConcepts.filter((c) => c.id !== concept.id).sort((a, b) => a.title.localeCompare(b.title));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!otherId) return;
    setBusy(true);
    setError(null);
    try {
      const body =
        direction === 'needs'
          ? { fromConceptId: concept.id, toConceptId: otherId, type: 'builds_on' }
          : direction === 'leads'
            ? { fromConceptId: otherId, toConceptId: concept.id, type: 'builds_on' }
            : { fromConceptId: concept.id, toConceptId: otherId, type: 'related_to' };
      await api.post('/concept-links', body);
      setOtherId('');
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add that connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-border bg-surface p-5">
      <p className="eyebrow">Connect this topic</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1.5">
          <label htmlFor="link-direction" className="block text-small font-medium text-fg">
            This topic
          </label>
          <select id="link-direction" value={direction} onChange={(e) => setDirection(e.target.value as Direction)} className="h-10 min-w-[11rem] px-3 text-sm">
            <option value="needs">needs first…</option>
            <option value="leads">leads to…</option>
            <option value="related">is related to…</option>
          </select>
        </div>
        <div className="min-w-[12rem] flex-1 space-y-1.5">
          <label htmlFor="link-other" className="block text-small font-medium text-fg">
            Topic
          </label>
          <select id="link-other" value={otherId} onChange={(e) => setOtherId(e.target.value)} className="h-10 w-full px-3 text-sm">
            <option value="">Choose a topic</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={busy || !otherId} className="h-10">
          {busy ? 'Adding…' : 'Add connection'}
        </Button>
      </div>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </form>
  );
}

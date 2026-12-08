'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { layoutMap, type MapLink } from '@/lib/graph-layout';
import type { Concept } from '@/types/api';
import { Badge } from '@/components/ui/badge';

const STATUS_LABEL: Record<string, string> = { new: 'New', exploring: 'Exploring', practicing: 'Practising', comfortable: 'Comfortable' };

/**
 * Your topics as a plain list, grouped by area and in the order you would learn them (what a topic needs comes first).
 * It is drawn from the same layout as the map picture, so the two can never disagree. A red dot marks what is ready to
 * start: not started yet, and everything it needs is being practised or known.
 */
export function TopicList({ concepts, links }: { concepts: Concept[]; links: MapLink[] }) {
  const [filter, setFilter] = useState('');

  const groups = useMemo(() => {
    const layout = layoutMap(concepts, links);
    const byId = new Map(concepts.map((c) => [c.id, c]));
    return layout.lanes.map((lane) => ({
      id: lane.id,
      title: lane.title,
      nodes: layout.nodes
        .filter((n) => n.laneId === lane.id)
        .sort((a, b) => a.column - b.column || a.y - b.y)
        .map((n) => ({ node: n, concept: byId.get(n.id) as Concept })),
    }));
  }, [concepts, links]);

  const q = filter.trim().toLowerCase();
  const visible = groups
    .map((g) => ({ ...g, nodes: g.nodes.filter(({ concept }) => !q || concept.title.toLowerCase().includes(q) || (concept.summary ?? '').toLowerCase().includes(q)) }))
    .filter((g) => g.nodes.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="topic-filter" className="sr-only">
          Find a topic
        </label>
        <input
          id="topic-filter"
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find a topic"
          autoComplete="off"
          className="h-10 w-full max-w-sm rounded-md border border-border bg-surface px-3 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none focus:ring-2 focus:ring-fg/10"
        />
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-muted-fg">No topic matches “{filter}”.</p>
      ) : (
        visible.map((group) => (
          <section key={group.id} aria-labelledby={`lane-${group.id}`} className="space-y-2">
            <h2 id={`lane-${group.id}`} className="eyebrow flex items-baseline gap-2">
              {group.title}
              <span className="font-mono text-label text-muted-fg">{group.nodes.length}</span>
            </h2>
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {group.nodes.map(({ node, concept }) => (
                <li key={concept.id}>
                  <Link href={`/map/${concept.id}`} className="flex min-h-[52px] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2">
                    <span aria-hidden className={`h-2 w-2 flex-shrink-0 rounded-full ${node.ready ? 'bg-signal' : 'bg-transparent'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-fg">
                        {concept.title}
                        {node.ready && <span className="sr-only"> (ready to start)</span>}
                      </span>
                      {concept.summary && <span className="block truncate text-sm text-muted-fg">{concept.summary}</span>}
                    </span>
                    <span className="flex flex-shrink-0 items-center gap-2">
                      {concept.kind !== 'concept' && concept.kind !== 'area' && <Badge className="hidden sm:inline-flex">{concept.kind}</Badge>}
                      <Badge tone={concept.status === 'practicing' || concept.status === 'comfortable' ? 'accent' : 'neutral'}>{STATUS_LABEL[concept.status ?? 'new']}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

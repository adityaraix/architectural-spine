'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import { chainOf, layoutMap, type MapLink } from '@/lib/graph-layout';
import { useTravel } from '@/lib/travel';
import type { Concept, ConceptDetail } from '@/types/api';
import { Skeleton } from '@/components/ui/skeleton';
import { WebGraph, type WebEdge } from '@/components/map/web-graph';

/** This topic and everything within reach of it, as a moving web. Clicking a dot travels to that topic. */
export function ConceptWeb({ concept, spaceConcepts }: { concept: ConceptDetail; spaceConcepts: Concept[] }) {
  const { go } = useTravel();
  const [links, setLinks] = useState<MapLink[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    api
      .get<MapLink[]>(`/concept-links?spaceId=${concept.spaceId}`, { keepMs: 30_000 })
      .then((l) => live && setLinks(l))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [concept.spaceId, concept.outgoing.length, concept.incoming.length]);

  const web = useMemo(() => {
    if (!links) return null;
    const edges = layoutMap(spaceConcepts, links).edges;
    const chain = chainOf(concept.id, edges);
    const keep = new Set([concept.id, ...chain.needs, ...chain.unlocks]);
    // Anything one step away by any kind of link, so related and part-of topics show up too.
    for (const l of links) {
      if (l.fromConceptId === concept.id) keep.add(l.toConceptId);
      if (l.toConceptId === concept.id) keep.add(l.fromConceptId);
    }
    const nodes = spaceConcepts.filter((c) => keep.has(c.id)).map((c) => ({ id: c.id, title: c.title, status: c.status }));
    const webEdges: WebEdge[] = links.filter((l) => keep.has(l.fromConceptId) && keep.has(l.toConceptId)).map((l) => ({ from: l.fromConceptId, to: l.toConceptId, type: l.type }));
    return { nodes, edges: webEdges };
  }, [links, spaceConcepts, concept.id]);

  if (failed) return <p className="text-sm text-danger">Could not draw this topic’s connections.</p>;
  if (!web) return <Skeleton className="h-[340px] w-full" />;
  if (web.nodes.length < 2) {
    return (
      <div className="dot-field rounded-lg border border-border px-5 py-10 text-center">
        <p className="text-sm font-medium text-fg">No connections yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-fg">Say what this topic needs first, or what it leads to (in the Map tab), and it shows up here as a web.</p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <WebGraph
        nodes={web.nodes}
        edges={web.edges}
        focusId={concept.id}
        label={`${concept.title} and the topics connected to it, drawn as a web. Arrows point from what you learn first to what builds on it.`}
        onOpen={(id, relation) => go(`/map/${id}${window.location.hash}`, relation)}
      />
      <p className="text-xs text-muted-fg">Hover a dot to follow its links, drag one to move it, click to go there.</p>
    </div>
  );
}

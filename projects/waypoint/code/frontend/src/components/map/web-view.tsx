'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api-client';
import type { Concept } from '@/types/api';
import type { MapLink } from '@/lib/graph-layout';
import { Skeleton } from '@/components/ui/skeleton';
import { WebGraph } from './web-graph';

/** The whole map as one moving web: pan by dragging the background, zoom with the wheel, click a dot to open it. */
export function WebView({ concepts, spaceId }: { concepts: Concept[]; spaceId: string }) {
  const router = useRouter();
  const [links, setLinks] = useState<MapLink[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setFailed(false);
    api
      .get<MapLink[]>(`/concept-links?spaceId=${spaceId}`, { keepMs: 30_000 })
      .then((l) => live && setLinks(l))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [spaceId]);

  const nodes = useMemo(() => concepts.map((c) => ({ id: c.id, title: c.title, status: c.status })), [concepts]);
  const edges = useMemo(() => (links ?? []).map((l) => ({ from: l.fromConceptId, to: l.toConceptId, type: l.type })), [links]);

  if (failed) return <p className="text-sm text-danger">Could not load the links between your topics.</p>;
  if (!links) return <Skeleton className="h-[560px] w-full" />;
  return (
    <div className="space-y-2">
      <WebGraph nodes={nodes} edges={edges} height={560} global label="All your topics drawn as a web. Arrows point from what you learn first to what builds on it." onOpen={(id) => router.push(`/map/${id}`)} />
      <p className="text-xs text-muted-fg">Hover a dot to follow its links, drag it to move it, drag the background to pan, scroll to zoom, click to open.</p>
    </div>
  );
}

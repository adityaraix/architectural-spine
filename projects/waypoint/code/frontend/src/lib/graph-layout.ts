import type { ConceptKind, ConceptLinkType, ConceptStatus } from '@/types/api';

export interface MapConcept {
  id: string;
  title: string;
  kind: ConceptKind;
  status: ConceptStatus | null;
  summary: string | null;
}

export interface MapLink {
  id: string;
  fromConceptId: string;
  toConceptId: string;
  type: ConceptLinkType;
}

export interface PlacedNode extends MapConcept {
  x: number;
  y: number;
  /** Which column it sits in: 0 is "nothing needed first", each step right needs the one before. */
  column: number;
  laneId: string;
  /** Not started, and everything it needs is already being practised or known: a good next thing to start. */
  ready: boolean;
}

export interface Lane {
  id: string;
  title: string;
  y: number;
  height: number;
}

export interface MapEdge {
  id: string;
  type: 'builds_on' | 'related_to';
  from: string;
  to: string;
}

export interface MapLayout {
  nodes: PlacedNode[];
  lanes: Lane[];
  edges: MapEdge[];
  width: number;
  height: number;
  columns: number;
}

export const NODE_W = 188;
export const NODE_H = 48;
export const COL_GAP = 84;
export const ROW_GAP = 12;
export const LANE_HEAD = 36;
export const LANE_GAP = 18;
export const PAD = 20;
const LANE_FOOT = 12;
const OTHER_LANE = '__other';

const STARTED: ReadonlySet<ConceptStatus | null> = new Set(['practicing', 'comfortable']);

/**
 * Lays the map out as swimlanes. Each area is a lane; the topics inside it sit
 * in columns by what they need first, so reading left to right follows the
 * order you would learn them in, and an arrow can cross lanes. Topics with no
 * area share a last lane. Only "builds on" links decide position; "related"
 * links are drawn but move nothing; "part of" decides the lane. Safe on any
 * input, including cycles and links to things that are not there.
 */
export function layoutMap(concepts: MapConcept[], links: MapLink[]): MapLayout {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const partOf = links.filter((l) => l.type === 'part_of' && byId.has(l.fromConceptId) && byId.has(l.toConceptId) && l.fromConceptId !== l.toConceptId);

  // An area with something in it becomes a lane. An empty area is just another topic.
  const laneAreas = new Set<string>();
  for (const l of partOf) if (byId.get(l.toConceptId)!.kind === 'area' && byId.get(l.fromConceptId)!.kind !== 'area') laneAreas.add(l.toConceptId);

  const nodesIn = concepts.filter((c) => !laneAreas.has(c.id));
  const placeable = new Set(nodesIn.map((c) => c.id));

  const laneOf = new Map<string, string>();
  for (const l of partOf) {
    if (laneAreas.has(l.toConceptId) && placeable.has(l.fromConceptId) && !laneOf.has(l.fromConceptId)) laneOf.set(l.fromConceptId, l.toConceptId);
  }

  const builds = links.filter((l) => l.type === 'builds_on' && placeable.has(l.fromConceptId) && placeable.has(l.toConceptId) && l.fromConceptId !== l.toConceptId);
  const prerequisites = new Map<string, string[]>();
  for (const l of builds) prerequisites.set(l.fromConceptId, [...(prerequisites.get(l.fromConceptId) ?? []), l.toConceptId]);

  // Longest-path layering, relaxed a bounded number of times so a cycle cannot loop forever.
  const layer = new Map<string, number>(nodesIn.map((c) => [c.id, 0]));
  for (let pass = 0; pass < nodesIn.length; pass += 1) {
    let changed = false;
    for (const l of builds) {
      const want = (layer.get(l.toConceptId) ?? 0) + 1;
      if (want > (layer.get(l.fromConceptId) ?? 0) && want < nodesIn.length) {
        layer.set(l.fromConceptId, want);
        changed = true;
      }
    }
    if (!changed) break;
  }
  // Close any gaps so the picture has no empty columns.
  const usedLayers = [...new Set(nodesIn.map((c) => layer.get(c.id) ?? 0))].sort((a, b) => a - b);
  const columnOf = new Map(usedLayers.map((l, i) => [l, i]));
  const column = (id: string) => columnOf.get(layer.get(id) ?? 0) ?? 0;

  // Lanes in a steady order: areas by name, the "no area" lane last.
  const laneIds = [...laneAreas].sort((a, b) => byId.get(a)!.title.localeCompare(byId.get(b)!.title));
  if (nodesIn.some((c) => !laneOf.has(c.id))) laneIds.push(OTHER_LANE);

  const rowOf = new Map<string, number>();
  const lanes: Lane[] = [];
  const nodes: PlacedNode[] = [];
  const readyOf = (c: MapConcept) => (c.status === null || c.status === 'new') && (prerequisites.get(c.id) ?? []).every((p) => STARTED.has(byId.get(p)?.status ?? null));

  let top = PAD;
  for (const laneId of laneIds) {
    const members = nodesIn.filter((c) => (laneOf.get(c.id) ?? OTHER_LANE) === laneId);
    let rows = 1;
    for (let col = 0; col < usedLayers.length; col += 1) {
      const cell = members.filter((c) => column(c.id) === col);
      // Line a topic up with the average height of what it needs, so arrows stay short.
      const key = (c: MapConcept) => {
        const ps = (prerequisites.get(c.id) ?? []).filter((p) => rowOf.has(p));
        return ps.length ? ps.reduce((n, p) => n + rowOf.get(p)!, 0) / ps.length : Number.MAX_SAFE_INTEGER;
      };
      cell.sort((a, b) => key(a) - key(b) || a.title.localeCompare(b.title));
      cell.forEach((c, i) => rowOf.set(c.id, i));
      rows = Math.max(rows, cell.length);
    }
    const height = LANE_HEAD + rows * NODE_H + (rows - 1) * ROW_GAP + LANE_FOOT;
    lanes.push({ id: laneId, title: laneId === OTHER_LANE ? 'Not in an area' : byId.get(laneId)!.title, y: top, height });
    for (const c of members) {
      nodes.push({
        ...c,
        laneId,
        column: column(c.id),
        x: PAD + column(c.id) * (NODE_W + COL_GAP),
        y: top + LANE_HEAD + (rowOf.get(c.id) ?? 0) * (NODE_H + ROW_GAP),
        ready: readyOf(c),
      });
    }
    top += height + LANE_GAP;
  }

  const edges: MapEdge[] = links
    .filter((l): l is MapLink & { type: 'builds_on' | 'related_to' } => (l.type === 'builds_on' || l.type === 'related_to') && placeable.has(l.fromConceptId) && placeable.has(l.toConceptId))
    .map((l) => ({ id: l.id, type: l.type, from: l.fromConceptId, to: l.toConceptId }));

  const cols = Math.max(1, usedLayers.length);
  return {
    nodes,
    lanes,
    edges,
    columns: cols,
    width: PAD * 2 + cols * NODE_W + (cols - 1) * COL_GAP,
    height: Math.max(PAD * 2, top - LANE_GAP + PAD),
  };
}

/**
 * Everything a topic depends on (directly or through other topics), and
 * everything that depends on it. Used to light up the whole chain when a topic
 * is selected. Safe on cycles.
 */
export function chainOf(id: string, edges: MapEdge[]): { needs: Set<string>; unlocks: Set<string> } {
  const needsOf = new Map<string, string[]>(); // topic -> what it builds on
  const unlockedBy = new Map<string, string[]>(); // topic -> what builds on it
  for (const e of edges) {
    if (e.type !== 'builds_on') continue;
    needsOf.set(e.from, [...(needsOf.get(e.from) ?? []), e.to]);
    unlockedBy.set(e.to, [...(unlockedBy.get(e.to) ?? []), e.from]);
  }
  const reach = (graph: Map<string, string[]>) => {
    const seen = new Set<string>();
    const queue = [id];
    while (queue.length) {
      for (const next of graph.get(queue.pop()!) ?? []) {
        if (next !== id && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  };
  return { needs: reach(needsOf), unlocks: reach(unlockedBy) };
}

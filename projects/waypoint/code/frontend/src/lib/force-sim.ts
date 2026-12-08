/**
 * A small force simulation for the web view of topics: every node pushes the others away, each link pulls its two
 * ends together like a spring, and a faint pull to the centre keeps the whole thing from drifting. It is the same
 * idea as d3-force in about sixty lines, with no dependency and no randomness, so the same map always settles the
 * same way and the code can be tested.
 */
export interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Drawn radius, also used to keep nodes from overlapping. */
  r: number;
  /** Held in place (while being dragged). */
  fixed?: boolean;
}

export interface SimEdge {
  source: string;
  target: string;
}

export interface SimOptions {
  repulsion: number;
  linkLength: number;
  linkStrength: number;
  centering: number;
  damping: number;
}

export const LOCAL_FORCES: SimOptions = { repulsion: 5200, linkLength: 96, linkStrength: 0.22, centering: 0.04, damping: 0.78 };
export const GLOBAL_FORCES: SimOptions = { repulsion: 6500, linkLength: 100, linkStrength: 0.16, centering: 0.03, damping: 0.78 };

/** Places nodes on an outward spiral, so no two start on top of each other and the result is always the same. */
export function seedNodes(items: Array<{ id: string; r: number }>, spacing = 34): SimNode[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return items.map((it, i) => {
    const radius = spacing * Math.sqrt(i + 0.5);
    return { id: it.id, r: it.r, x: Math.cos(i * golden) * radius, y: Math.sin(i * golden) * radius, vx: 0, vy: 0 };
  });
}

/** Advances the simulation one step. `alpha` runs from 1 (hot) down to 0 (still) and scales every push. */
export function tick(nodes: SimNode[], edges: SimEdge[], alpha: number, o: SimOptions): void {
  const byId = new Map(nodes.map((n) => [n.id, n]));

  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 1) {
        // Exactly on top of each other: nudge apart along a fixed direction.
        dx = 1;
        dy = 0.5;
        d2 = 1.25;
      }
      const d = Math.sqrt(d2);
      const push = (o.repulsion / Math.max(d2, 400)) * alpha;
      const fx = (dx / d) * push;
      const fy = (dy / d) * push;
      a.vx -= fx;
      a.vy -= fy;
      b.vx += fx;
      b.vy += fy;
    }
  }

  for (const e of edges) {
    const s = byId.get(e.source);
    const t = byId.get(e.target);
    if (!s || !t) continue;
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const pull = ((d - o.linkLength) / d) * o.linkStrength * alpha;
    s.vx += dx * pull * 0.5;
    s.vy += dy * pull * 0.5;
    t.vx -= dx * pull * 0.5;
    t.vy -= dy * pull * 0.5;
  }

  for (const n of nodes) {
    n.vx -= n.x * o.centering * alpha;
    n.vy -= n.y * o.centering * alpha;
    n.vx *= o.damping;
    n.vy *= o.damping;
    if (n.fixed) {
      n.vx = 0;
      n.vy = 0;
    } else {
      n.x += n.vx;
      n.y += n.vy;
    }
  }
}

/** Runs the simulation until it is still, without drawing: for people who asked for less motion. */
export function settle(nodes: SimNode[], edges: SimEdge[], o: SimOptions, steps = 300): void {
  for (let i = 0; i < steps; i++) tick(nodes, edges, Math.max(0.02, 1 - i / steps), o);
}

export function bounds(nodes: SimNode[]) {
  if (nodes.length === 0) return { minX: -1, maxX: 1, minY: -1, maxY: 1 };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.r);
    maxX = Math.max(maxX, n.x + n.r);
    minY = Math.min(minY, n.y - n.r);
    maxY = Math.max(maxY, n.y + n.r);
  }
  return { minX, maxX, minY, maxY };
}

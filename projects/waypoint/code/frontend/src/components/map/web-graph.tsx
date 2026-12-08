'use client';

import { useEffect, useMemo, useRef } from 'react';
import { bounds, GLOBAL_FORCES, LOCAL_FORCES, seedNodes, settle, tick, type SimEdge, type SimNode } from '@/lib/force-sim';
import { readMotionEnv } from '@/lib/motion';
import type { ConceptStatus } from '@/types/api';

export interface WebNode {
  id: string;
  title: string;
  status: ConceptStatus | null;
}

export interface WebEdge {
  /** For `builds_on`, `from` is the topic that needs `to` first. */
  from: string;
  to: string;
  type: 'builds_on' | 'related_to' | 'part_of';
}

const FILL: Record<string, number> = { new: 0, exploring: 0.25, practicing: 0.5, comfortable: 1 };
const clip = (t: string, max = 24) => (t.length > max ? `${t.slice(0, max - 1)}…` : t);

interface Palette {
  fg: string;
  muted: string;
  border: string;
  bg: string;
  signal: string;
}

function readPalette(): Palette {
  const s = getComputedStyle(document.documentElement);
  const get = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return { fg: get('--color-fg', '#111'), muted: get('--color-muted-fg', '#777'), border: get('--color-border', '#ccc'), bg: get('--color-bg', '#fff'), signal: get('--color-signal', '#d92f1a') };
}

/**
 * The topics as a web, the way a note graph looks: every topic is a dot, every link a thread, and the whole thing
 * moves like it has weight. Hover a topic and its neighbours light up while small beads run along its links, in the
 * direction you would learn them. Drag a dot and the web follows. Click one to go there.
 *
 * It is drawn on one canvas by a small physics loop that stops by itself once the web is still, so it costs nothing
 * at rest. For people who asked for less motion it is settled in one go and drawn once.
 */
export function WebGraph({
  nodes,
  edges,
  focusId,
  height = 340,
  global = false,
  onOpen,
  label,
}: {
  nodes: WebNode[];
  edges: WebEdge[];
  /** The topic whose page this is on: drawn in red and larger. */
  focusId?: string;
  height?: number;
  /** Many topics: pan by dragging the background and zoom with the wheel. */
  global?: boolean;
  /** `relation` says whether the topic is one you need first ('back') or one that builds on this one ('next'). */
  onOpen: (id: string, relation: 'back' | 'next') => void;
  label: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;

  // A new set of topics or links restarts the simulation; anything else (a status change) just repaints.
  const shape = useMemo(() => JSON.stringify([nodes.map((n) => n.id), edges.map((e) => `${e.from}>${e.to}:${e.type}`), focusId]), [nodes, edges, focusId]);
  const titles = useRef(new Map<string, WebNode>());
  titles.current = new Map(nodes.map((n) => [n.id, n]));

  useEffect(() => {
    const el = canvas.current;
    const box = wrap.current;
    if (!el || !box) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;

    const degree = new Map<string, number>();
    for (const e of edges) {
      degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
      degree.set(e.to, (degree.get(e.to) ?? 0) + 1);
    }
    const ids = new Set(nodes.map((n) => n.id));
    const links = edges.filter((e) => ids.has(e.from) && ids.has(e.to));
    const radius = (id: string) => (id === focusId ? 11 : 5 + Math.min(5, Math.sqrt(degree.get(id) ?? 0) * 1.8));
    // The focus topic starts first, so the spiral puts it in the middle.
    const order = [...nodes].sort((a, b) => (a.id === focusId ? -1 : b.id === focusId ? 1 : 0));
    const sim: SimNode[] = seedNodes(order.map((n) => ({ id: n.id, r: radius(n.id) })));
    const simEdges: SimEdge[] = links.map((e) => ({ source: e.from, target: e.to }));
    const forces = global ? GLOBAL_FORCES : LOCAL_FORCES;
    const neighbours = new Map<string, Set<string>>();
    for (const e of links) {
      if (!neighbours.has(e.from)) neighbours.set(e.from, new Set());
      if (!neighbours.has(e.to)) neighbours.set(e.to, new Set());
      neighbours.get(e.from)!.add(e.to);
      neighbours.get(e.to)!.add(e.from);
    }
    const byId = new Map(sim.map((n) => [n.id, n]));

    let width = box.clientWidth || 600;
    let dpr = 1;
    let alpha = 1;
    let hover: string | null = null;
    let dragging: { id: string; moved: boolean; sx: number; sy: number } | null = null;
    let panning: { x: number; y: number; ox: number; oy: number } | null = null;
    let view = { x: 0, y: 0, k: 1 };
    let userView = false;
    let raf = 0;
    let palette = readPalette();
    let paletteAt = 0;
    const calm = readMotionEnv().reducedMotion;

    const resize = () => {
      width = box.clientWidth || width;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      el.style.height = `${height}px`;
    };

    const fit = () => {
      const b = bounds(sim);
      const w = b.maxX - b.minX + 90;
      const h = b.maxY - b.minY + 50;
      const k = Math.min(width / w, height / h, global ? 2.4 : 1.5);
      return { k, x: -((b.minX + b.maxX) / 2) * k, y: -((b.minY + b.maxY) / 2) * k };
    };

    const toWorld = (px: number, py: number) => ({ x: (px - width / 2 - view.x) / view.k, y: (py - height / 2 - view.y) / view.k });
    const pick = (px: number, py: number): string | null => {
      const p = toWorld(px, py);
      let best: string | null = null;
      let bestD = Infinity;
      for (const n of sim) {
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d < n.r + 6 / view.k && d < bestD) {
          best = n.id;
          bestD = d;
        }
      }
      return best;
    };

    const draw = (now: number) => {
      if (now - paletteAt > 600) {
        palette = readPalette();
        paletteAt = now;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(width / 2 + view.x, height / 2 + view.y);
      ctx.scale(view.k, view.k);
      const lit = hover ? new Set([hover, ...(neighbours.get(hover) ?? [])]) : null;

      // Threads. Arrows point from what you learn first toward what builds on it.
      for (const e of links) {
        const needer = byId.get(e.from)!;
        const needed = byId.get(e.to)!;
        const [a, b] = e.type === 'builds_on' ? [needed, needer] : [needer, needed];
        const hot = hover !== null && (e.from === hover || e.to === hover);
        ctx.globalAlpha = lit && !hot ? 0.12 : hot ? 1 : 0.55;
        ctx.strokeStyle = hot ? palette.fg : palette.muted;
        ctx.lineWidth = (hot ? 1.8 : 1.1) / view.k;
        ctx.setLineDash(e.type === 'related_to' ? [4 / view.k, 4 / view.k] : []);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (e.type === 'builds_on') {
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          const tx = b.x - Math.cos(ang) * (b.r + 2);
          const ty = b.y - Math.sin(ang) * (b.r + 2);
          const s = 5 / Math.sqrt(view.k);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx - Math.cos(ang - 0.45) * s, ty - Math.sin(ang - 0.45) * s);
          ctx.lineTo(tx - Math.cos(ang + 0.45) * s, ty - Math.sin(ang + 0.45) * s);
          ctx.closePath();
          ctx.fill();
        }
        // Beads travelling along a hovered topic's links.
        if (hot && !calm) {
          for (let i = 0; i < 2; i++) {
            const t = ((now / 1500 + i * 0.5) % 1);
            ctx.globalAlpha = 1;
            ctx.fillStyle = palette.signal;
            ctx.beginPath();
            ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2.6 / Math.sqrt(view.k), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Dots and labels.
      for (const n of sim) {
        const meta = titles.current.get(n.id);
        const dim = lit !== null && !lit.has(n.id);
        const focus = n.id === focusId;
        ctx.globalAlpha = dim ? 0.18 : 1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = palette.bg;
        ctx.fill();
        ctx.lineWidth = (focus || n.id === hover ? 2.4 : 1.6) / Math.sqrt(view.k);
        ctx.strokeStyle = focus ? palette.signal : palette.fg;
        ctx.stroke();
        const fill = focus ? 1 : FILL[meta?.status ?? 'new'] ?? 0;
        if (fill > 0) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.arc(n.x, n.y, n.r - 1.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill);
          ctx.closePath();
          ctx.fillStyle = focus ? palette.signal : palette.fg;
          ctx.fill();
        }
        const near = hover === n.id || lit?.has(n.id) === true;
        const show = focus || near || (!global && (nodes.length <= 12 || (neighbours.get(focusId ?? '')?.has(n.id) ?? true))) || (global && view.k > 0.9 && (degree.get(n.id) ?? 0) >= 2);
        if (show && meta) {
          ctx.font = `${(focus || n.id === hover ? 600 : 500) / 1} ${12 / Math.sqrt(view.k)}px Inter, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = palette.fg;
          ctx.fillText(clip(meta.title), n.x, n.y + n.r + 4 / Math.sqrt(view.k));
        }
      }
      ctx.globalAlpha = 1;
    };

    // Loop: physics while the web is moving or a topic is hovered (for the beads); idle otherwise.
    const frame = (now: number) => {
      raf = 0;
      if (alpha > 0.015 || dragging) {
        tick(sim, simEdges, dragging ? Math.max(alpha, 0.25) : alpha, forces);
        if (!dragging) alpha *= 0.985;
      }
      if (!userView) {
        const target = fit();
        view = { k: view.k + (target.k - view.k) * 0.12, x: view.x + (target.x - view.x) * 0.12, y: view.y + (target.y - view.y) * 0.12 };
      }
      draw(now);
      if (alpha > 0.015 || dragging || (hover && !calm)) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    resize();
    if (calm) {
      settle(sim, simEdges, forces);
      view = fit();
      alpha = 0;
      draw(performance.now());
    } else {
      wake();
    }

    const local = (ev: PointerEvent | WheelEvent) => {
      const r = el.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };
    const setHover = (id: string | null) => {
      if (id === hover) return;
      hover = id;
      el.style.cursor = id ? 'pointer' : panning ? 'grabbing' : global ? 'grab' : 'default';
      if (calm) draw(performance.now());
      else wake();
    };

    const onMove = (ev: PointerEvent) => {
      const p = local(ev);
      if (dragging) {
        const w = toWorld(p.x, p.y);
        const n = byId.get(dragging.id)!;
        n.x = w.x;
        n.y = w.y;
        if (Math.hypot(p.x - dragging.sx, p.y - dragging.sy) > 4) dragging.moved = true;
        if (calm) draw(performance.now());
        else wake();
        return;
      }
      if (panning) {
        view = { ...view, x: panning.ox + (p.x - panning.x), y: panning.oy + (p.y - panning.y) };
        userView = true;
        if (calm || !raf) draw(performance.now());
        return;
      }
      setHover(pick(p.x, p.y));
    };
    const onDown = (ev: PointerEvent) => {
      const p = local(ev);
      const id = pick(p.x, p.y);
      el.setPointerCapture(ev.pointerId);
      if (id) {
        dragging = { id, moved: false, sx: p.x, sy: p.y };
        byId.get(id)!.fixed = true;
        alpha = Math.max(alpha, 0.35);
        wake();
      } else if (global) {
        panning = { x: p.x, y: p.y, ox: view.x, oy: view.y };
        el.style.cursor = 'grabbing';
      }
    };
    const onUp = (ev: PointerEvent) => {
      if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId);
      if (dragging) {
        const d = dragging;
        byId.get(d.id)!.fixed = false;
        dragging = null;
        if (!d.moved && d.id !== focusId) {
          const e = links.find((l) => (l.from === focusId && l.to === d.id) || (l.to === focusId && l.from === d.id));
          const relation = e && e.type === 'builds_on' && e.from === focusId ? 'back' : 'next';
          openRef.current(d.id, relation);
        }
        wake();
      }
      panning = null;
      el.style.cursor = hover ? 'pointer' : global ? 'grab' : 'default';
    };
    const onLeave = () => {
      if (!dragging) setHover(null);
    };
    const onWheel = (ev: WheelEvent) => {
      if (!global) return;
      ev.preventDefault();
      const p = local(ev);
      const k = Math.min(3, Math.max(0.25, view.k * Math.exp(-ev.deltaY * 0.0015)));
      const before = toWorld(p.x, p.y);
      view = { k, x: p.x - width / 2 - before.x * k, y: p.y - height / 2 - before.y * k };
      userView = true;
      if (calm || !raf) draw(performance.now());
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('wheel', onWheel, { passive: false });
    const ro = new ResizeObserver(() => {
      resize();
      if (!raf) draw(performance.now());
    });
    ro.observe(box);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('wheel', onWheel);
    };
    // The simulation is rebuilt only when the shape of the web changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, height, global]);

  return (
    <div ref={wrap} className="dot-field overflow-hidden rounded-lg border border-border bg-surface">
      <canvas ref={canvas} role="img" aria-label={label} className={`block w-full ${global ? 'touch-none' : 'touch-pan-y'}`} style={{ height }} />
      {/* The same topics as plain links, for keyboards and screen readers. */}
      <ul className="sr-only">
        {nodes.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => onOpen(n.id, 'next')}>
              {n.id === focusId ? `${n.title} (this topic)` : `Open ${n.title}`}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

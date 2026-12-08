'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { api } from '@/lib/api-client';
import { chainOf, layoutMap, NODE_H, NODE_W, type MapLink, type PlacedNode } from '@/lib/graph-layout';
import type { Concept, ConceptStatus } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { useSidebar } from '@/lib/sidebar-context';

const STATUSES: Array<{ value: ConceptStatus; label: string; fill: number }> = [
  { value: 'new', label: 'New', fill: 0 },
  { value: 'exploring', label: 'Exploring', fill: 0.25 },
  { value: 'practicing', label: 'Practising', fill: 0.5 },
  { value: 'comfortable', label: 'Comfortable', fill: 1 },
];
const FILL: Record<string, number> = { new: 0, exploring: 0.25, practicing: 0.5, comfortable: 1 };

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.6;
const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));
const clip = (text: string, max = 22) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** A pie-slice path: how far along a topic is, drawn as a filled part of a circle. */
function slice(cx: number, cy: number, r: number, fraction: number): string {
  if (fraction >= 1) return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const angle = 2 * Math.PI * fraction;
  const x = cx + r * Math.sin(angle);
  const y = cy - r * Math.cos(angle);
  return `M${cx} ${cy}L${cx} ${cy - r}A${r} ${r} 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y}Z`;
}

function Glyph({ x, y, status, ready }: { x: number; y: number; status: ConceptStatus | null; ready: boolean }) {
  const fill = status ? FILL[status] ?? 0 : 0;
  return (
    <g>
      <circle cx={x} cy={y} r={7} fill="var(--color-surface)" stroke="currentColor" strokeWidth={1.4} />
      {fill > 0 && <path d={slice(x, y, 7, fill)} fill="currentColor" />}
      {ready && <circle cx={x + 6} cy={y - 6} r={3.4} fill="var(--color-signal)" stroke="var(--color-surface)" strokeWidth={1.4} />}
    </g>
  );
}

/**
 * The map as a workspace: one lane per area, columns by what you need first,
 * pan and zoom, and a detail panel. Select a topic to light up everything it
 * needs and everything it unlocks. A red dot marks what is ready to start.
 */
export function GraphView({ concepts, spaceId, onChanged }: { concepts: Concept[]; spaceId: string; onChanged: (concept: Concept) => void }) {
  const [links, setLinks] = useState<MapLink[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [onlyReady, setOnlyReady] = useState(false);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [busy, setBusy] = useState(false);
  // Moves made by the buttons (fit, centre on a topic) glide; dragging and scrolling follow the pointer exactly.
  const [glide, setGlide] = useState(false);
  const sidebar = useSidebar();
  const lastSel = useRef<string | null>(null);

  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);
  // Touch: one finger scrolls the page up and down (the browser's job, via touch-action) and pans sideways; two fingers
  // pan and pinch-zoom together, so the map never traps a phone's scrolling.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; k: number; mx: number; my: number; vx: number; vy: number } | null>(null);
  const fitted = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .get<MapLink[]>(`/concept-links?spaceId=${spaceId}`)
      .then((rows) => !cancelled && setLinks(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
    // links only change when the set of topics does (adding, removing); a status change does not move anything
  }, [spaceId, concepts.length]);

  const layout = useMemo(() => (links ? layoutMap(concepts, links) : null), [concepts, links]);
  const byId = useMemo(() => new Map(layout?.nodes.map((n) => [n.id, n])), [layout]);
  const chain = useMemo(() => (selected && layout ? chainOf(selected, layout.edges) : null), [selected, layout]);
  const lit = useMemo(() => (selected && chain ? new Set([selected, ...chain.needs, ...chain.unlocks]) : null), [selected, chain]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q && layout ? new Set(layout.nodes.filter((n) => n.title.toLowerCase().includes(q)).map((n) => n.id)) : null;
  }, [query, layout]);

  const fit = useCallback(() => {
    const el = wrap.current;
    if (!el || !layout) return;
    // On a phone, fitting everything makes the text unreadable: start at a readable size at the top left and let the person pan.
    const phone = el.clientWidth < 640;
    const k = phone ? 0.8 : clampZoom(Math.min((el.clientWidth - 24) / layout.width, (el.clientHeight - 24) / layout.height, 1));
    setGlide(true);
    setView(phone ? { k, x: 8, y: 8 } : { k, x: Math.max(12, (el.clientWidth - layout.width * k) / 2), y: Math.max(12, (el.clientHeight - layout.height * k) / 2) });
  }, [layout]);

  // Start zoomed out far enough to see everything.
  useEffect(() => {
    if (layout && !fitted.current) {
      fitted.current = true;
      fit();
    }
  }, [layout, fit]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number, smooth = false) => {
    const el = wrap.current;
    setGlide(smooth);
    setView((v) => {
      const k = clampZoom(v.k * factor);
      const px = cx ?? (el ? el.clientWidth / 2 : 0);
      const py = cy ?? (el ? el.clientHeight / 2 : 0);
      return { k, x: px - (px - v.x) * (k / v.k), y: py - (py - v.y) * (k / v.k) };
    });
  }, []);

  // Scroll to zoom toward the pointer. Registered by hand because React's wheel handler cannot stop the page from scrolling.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top, false);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt, layout]);

  function centerOn(node: PlacedNode) {
    const el = wrap.current;
    if (!el) return;
    // On a wide screen the detail panel covers the right side, so centre in what is left.
    const free = el.clientWidth >= 640 ? el.clientWidth - 368 : el.clientWidth;
    setGlide(true);
    setView((v) => ({ ...v, x: free / 2 - (node.x + NODE_W / 2) * v.k, y: el.clientHeight / 2 - (node.y + NODE_H / 2) * v.k }));
  }

  function startPinch(rect: DOMRect) {
    const [a, b] = [...pointers.current.values()];
    pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: view.k, mx: (a.x + b.x) / 2 - rect.left, my: (a.y + b.y) / 2 - rect.top, vx: view.x, vy: view.y };
    drag.current = null;
  }
  function onPointerDown(e: PointerEvent) {
    if ((e.target as Element).closest('[data-node]')) return;
    setGlide(false);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    if (pointers.current.size === 2) startPinch((e.currentTarget as Element).getBoundingClientRect());
    else drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
  }
  function onPointerMove(e: PointerEvent) {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = pinch.current;
    if (p && pointers.current.size >= 2) {
      const rect = (e.currentTarget as Element).getBoundingClientRect();
      const [a, b] = [...pointers.current.values()];
      const k = clampZoom(p.k * ((Math.hypot(a.x - b.x, a.y - b.y) || 1) / p.dist));
      const ratio = k / p.k;
      const mx = (a.x + b.x) / 2 - rect.left;
      const my = (a.y + b.y) / 2 - rect.top;
      // Keep the point between the fingers fixed while they spread, and follow them as they move.
      setView({ k, x: mx - (p.mx - p.vx) * ratio, y: my - (p.my - p.vy) * ratio });
      return;
    }
    const d = drag.current;
    if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }));
  }
  const endDrag = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    pinch.current = null;
    const rest = [...pointers.current.values()][0];
    // One finger left after a pinch: carry on panning from where it is, without a jump.
    drag.current = rest ? { x: rest.x, y: rest.y, vx: view.x, vy: view.y } : null;
  };

  function onKey(e: KeyboardEvent, id: string) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelected(id);
    }
  }

  async function setStatus(node: PlacedNode, status: ConceptStatus) {
    setBusy(true);
    try {
      onChanged(await api.patch<Concept>(`/concepts/${node.id}`, { status }));
    } finally {
      setBusy(false);
    }
  }

  if (failed) return <p className="text-sm text-danger">Could not draw the map. Switch to the list and try again.</p>;
  if (!layout) return <Skeleton className="h-96 w-full" />;

  const sel = selected ? byId.get(selected) ?? null : null;
  if (sel) lastSel.current = sel.id;
  // The panel keeps showing the last topic while it slides away.
  const shown = (sel ?? (lastSel.current ? byId.get(lastSel.current) : null)) ?? null;
  const name = (id: string) => byId.get(id)?.title ?? '';
  const needs = sel && chain ? [...chain.needs] : [];
  const directNeeds = shown ? layout.edges.filter((e) => e.type === 'builds_on' && e.from === shown.id).map((e) => e.to) : [];
  const directUnlocks = shown ? layout.edges.filter((e) => e.type === 'builds_on' && e.to === shown.id).map((e) => e.from) : [];
  const readyCount = layout.nodes.filter((n) => n.ready).length;

  const nodeDim = (n: PlacedNode) => {
    if (lit && !lit.has(n.id)) return true;
    if (!lit && onlyReady && !n.ready) return true;
    if (matches && !matches.has(n.id)) return true;
    return false;
  };

  return (
    <div className="flex h-[calc(100dvh-15rem)] min-h-[28rem] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-fg" />
          <input
            aria-label="Find a topic on the map"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !matches) return;
              const first = layout.nodes.find((n) => matches.has(n.id));
              if (first) {
                setSelected(first.id);
                centerOn(first);
              }
            }}
            placeholder="Find a topic"
            className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-fg placeholder:text-muted-fg focus:border-fg focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyReady((v) => !v)}
          aria-pressed={onlyReady}
          className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${onlyReady ? 'border-fg bg-fg text-bg' : 'border-border text-fg hover:border-fg/50'}`}
        >
          <span aria-hidden className="h-2 w-2 rounded-full bg-signal" />
          Ready to start{readyCount > 0 ? ` · ${readyCount}` : ''}
        </button>
        <div className="flex items-center rounded-md border border-border" role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.25, undefined, undefined, true)} className="h-9 w-9 text-fg hover:bg-muted">−</button>
          <button type="button" onClick={fit} className="h-9 border-x border-border px-3 font-mono text-label uppercase tracking-wider text-fg hover:bg-muted">Fit</button>
          <button type="button" aria-label="Zoom in" onClick={() => zoomAt(1.25, undefined, undefined, true)} className="h-9 w-9 text-fg hover:bg-muted">+</button>
        </div>
        <button
          type="button"
          onClick={() => {
            sidebar.toggle();
            setTimeout(fit, 330); // after the sidebar has finished sliding, fit the picture to the new width
          }}
          aria-pressed={sidebar.hidden}
          className={`hidden h-9 items-center gap-2 rounded-md border px-3 text-sm transition-colors md:inline-flex ${sidebar.hidden ? 'border-fg bg-fg text-bg' : 'border-border text-fg hover:border-fg/50'}`}
        >
          Full canvas
        </button>
      </div>

      <div className="relative min-h-0 flex-1">

      <div
        ref={wrap}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="dot-field relative h-full cursor-grab touch-pan-y select-none overflow-hidden rounded-lg border border-border bg-surface active:cursor-grabbing"
      >
        <svg width="100%" height="100%" role="group" aria-label="Your map. What you need first is on the left." className="block">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="currentColor" />
            </marker>
          </defs>
          <g style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, transformOrigin: '0 0', transition: glide ? 'transform 450ms cubic-bezier(0.2, 0.7, 0.2, 1)' : 'none' }}>
            {layout.lanes.map((lane) => (
              <g key={lane.id}>
                <rect x={8} y={lane.y} width={layout.width - 16} height={lane.height} rx={12} fill="var(--color-bg)" fillOpacity={0.85} stroke="var(--color-border)" />
                <text x={22} y={lane.y + 22} className="fill-muted-fg font-mono text-label font-medium uppercase" style={{ letterSpacing: '0.1em' }}>
                  {clip(lane.title, 40)}
                </text>
              </g>
            ))}

            {layout.edges.map((edge) => {
              const from = byId.get(edge.from);
              const to = byId.get(edge.to);
              if (!from || !to) return null;
              // "builds on" points from what is needed to what needs it; "related" is a plain dashed line.
              const [a, b] = edge.type === 'builds_on' ? [to, from] : from.x <= to.x ? [from, to] : [to, from];
              const x1 = a.x + NODE_W;
              const y1 = a.y + NODE_H / 2;
              const x2 = b.x;
              const y2 = b.y + NODE_H / 2;
              const mid = Math.max(28, Math.abs(x2 - x1) / 2);
              let tone = 'var(--color-muted-fg)';
              let opacity = lit ? 0.12 : 0.55;
              if (lit && chain && selected) {
                const needed = edge.type === 'builds_on' && (edge.from === selected || chain.needs.has(edge.from)) && chain.needs.has(edge.to);
                const unlocked = edge.type === 'builds_on' && (edge.to === selected || chain.unlocks.has(edge.to)) && chain.unlocks.has(edge.from);
                if (needed) {
                  tone = 'var(--color-fg)';
                  opacity = 0.95;
                } else if (unlocked) {
                  tone = 'var(--color-signal)';
                  opacity = 0.95;
                }
              }
              return (
                <path
                  key={edge.id}
                  d={`M${x1} ${y1} C${x1 + mid} ${y1} ${x2 - mid} ${y2} ${x2} ${y2}`}
                  fill="none"
                  stroke={tone}
                  color={tone}
                  strokeWidth={lit && opacity > 0.9 ? 1.8 : 1.2}
                  strokeDasharray={edge.type === 'related_to' ? '3 4' : undefined}
                  markerEnd={edge.type === 'builds_on' ? 'url(#arrow)' : undefined}
                  opacity={opacity}
                />
              );
            })}

            {layout.nodes.map((node) => {
              const isSel = node.id === selected;
              return (
                <g
                  key={node.id}
                  data-node
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSel}
                  aria-label={`${node.title}${node.status ? `, ${node.status}` : ''}${node.ready ? ', ready to start' : ''}`}
                  onClick={() => {
                    setSelected(isSel ? null : node.id);
                    if (!isSel) centerOn(node);
                  }}
                  onKeyDown={(e) => onKey(e, node.id)}
                  className="cursor-pointer text-fg outline-none transition-opacity [&:focus-visible>rect]:stroke-[var(--color-fg)] [&:focus-visible>rect]:stroke-2"
                  opacity={nodeDim(node) ? 0.28 : 1}
                  style={{ animation: 'fade-in 400ms ease-out both', animationDelay: `${Math.min(node.column * 60, 600)}ms` }}
                >
                  <title>{node.title}</title>
                  <rect
                    x={node.x}
                    y={node.y}
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill="var(--color-surface)"
                    stroke={isSel ? 'var(--color-fg)' : 'var(--color-border)'}
                    strokeWidth={isSel ? 2 : 1.2}
                  />
                  <Glyph x={node.x + 20} y={node.y + NODE_H / 2} status={node.status} ready={node.ready} />
                  <text x={node.x + 38} y={node.y + 20} className="fill-fg text-small font-medium">
                    {clip(node.title)}
                  </text>
                  <text x={node.x + 38} y={node.y + 36} className="fill-muted-fg font-mono text-micro uppercase" style={{ letterSpacing: '0.08em' }}>
                    {node.status ? STATUSES.find((s) => s.value === node.status)?.label : 'Not started'}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
        <p className="pointer-events-none absolute left-3 top-2 font-mono text-micro uppercase tracking-wider text-muted-fg">Drag to move · pinch or scroll to zoom</p>
      </div>

      <div
        aria-live="polite"
        className={`absolute inset-x-3 bottom-3 z-10 max-h-[60%] overflow-y-auto rounded-lg border border-border bg-bg/95 p-5 shadow-lift backdrop-blur transition-all duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] sm:inset-x-auto sm:bottom-3 sm:right-3 sm:top-3 sm:max-h-none sm:w-[22rem] ${
          sel ? 'translate-x-0 translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0 sm:translate-x-8 sm:translate-y-0'
        }`}
      >
        {shown && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow">{shown.kind}</p>
                <h2 className="mt-1 text-xl font-semibold text-fg">{shown.title}</h2>
                {shown.summary && <p className="mt-1 max-w-prose text-sm text-muted-fg">{shown.summary}</p>}
              </div>
              <Link href={`/map/${shown.id}`} className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg hover:opacity-85">
                Open topic
              </Link>
            </div>

            <div>
              <p className="eyebrow mb-2">How far along</p>
              <div className="inline-flex flex-wrap gap-1 rounded-md border border-border p-0.5" role="group" aria-label="How far along">
                {STATUSES.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    disabled={busy}
                    aria-pressed={(shown.status ?? 'new') === s.value}
                    onClick={() => setStatus(shown, s.value)}
                    className={`rounded-sm px-3 py-1.5 text-sm transition-colors ${(shown.status ?? 'new') === s.value ? 'bg-accent text-accent-fg' : 'text-muted-fg hover:text-fg'}`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="eyebrow mb-2">Needs first</p>
                {directNeeds.length === 0 ? (
                  <p className="text-sm text-muted-fg">Nothing. You can start here.</p>
                ) : (
                  <ul className="space-y-1">
                    {directNeeds.map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => { setSelected(id); const n = byId.get(id); if (n) centerOn(n); }} className="text-left text-sm text-fg underline-offset-2 hover:underline">
                          {name(id)}
                        </button>
                      </li>
                    ))}
                    {needs.length > directNeeds.length && <li className="text-xs text-muted-fg">+ {needs.length - directNeeds.length} further back</li>}
                  </ul>
                )}
              </div>
              <div>
                <p className="eyebrow mb-2">Unlocks</p>
                {directUnlocks.length === 0 ? (
                  <p className="text-sm text-muted-fg">Nothing builds on this yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {directUnlocks.map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => { setSelected(id); const n = byId.get(id); if (n) centerOn(n); }} className="text-left text-sm text-fg underline-offset-2 hover:underline">
                          {name(id)}
                        </button>
                      </li>
                    ))}
                    {chain && chain.unlocks.size > directUnlocks.length && <li className="text-xs text-muted-fg">+ {chain.unlocks.size - directUnlocks.length} further on</li>}
                  </ul>
                )}
              </div>
            </div>
            <Button variant="ghost" onClick={() => setSelected(null)} className="px-0 text-sm text-muted-fg">
              Clear selection
            </Button>
          </div>
        )}
      </div>
      <div
        className={`pointer-events-none absolute bottom-3 left-3 z-10 hidden max-w-[28rem] space-y-2 rounded-lg border border-border bg-bg/90 p-3 backdrop-blur transition-opacity duration-300 sm:block ${sel ? 'opacity-0' : 'opacity-100'}`}
        aria-hidden={!!sel}
      >
        <p className="text-xs text-muted-fg">Select a topic to see what it needs first and what it unlocks. The red dot marks topics you can start now.</p>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-micro uppercase tracking-wider text-muted-fg" aria-label="Key">
          {STATUSES.map((s) => (
            <li key={s.value} className="flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="text-fg">
                <circle cx="7" cy="7" r="5.5" fill="var(--color-surface)" stroke="currentColor" strokeWidth="1.2" />
                {s.fill > 0 && <path d={slice(7, 7, 5.5, s.fill)} fill="currentColor" />}
              </svg>
              {s.label}
            </li>
          ))}
        </ul>
      </div>
      </div>
    </div>
  );
}

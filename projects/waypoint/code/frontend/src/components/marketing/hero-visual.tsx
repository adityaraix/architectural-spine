'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './marketing.css';

export const HERO_STEPS = [
  'Start with a topic you want to learn.',
  'Related topics appear, joined by what you need first.',
  'A learning path lights up, one step at a time.',
  'A practice activity is ready when you are.',
  'Capture a note. It links back to the topic.',
  'A project grows from what you have learned.',
] as const;

const STEP_COUNT = HERO_STEPS.length;
export const STEP_MS = 2700;

type Pt = { x: number; y: number };
type NodeId = 'vars' | 'funcs' | 'loops' | 'lists' | 'files' | 'project';

interface Layout {
  id: string;
  w: number;
  h: number;
  wide: boolean;
  lane: { y: number; h: number };
  node: { w: number; h: number };
  pos: Record<NodeId, Pt>;
  projectW: number;
  dock: Pt[];
  dockW: number;
  dockH: number;
}

const WIDE: Layout = {
  id: 'w',
  w: 640,
  h: 396,
  wide: true,
  lane: { y: 44, h: 232 },
  node: { w: 112, h: 44 },
  pos: { vars: { x: 24, y: 142 }, funcs: { x: 172, y: 92 }, loops: { x: 172, y: 192 }, lists: { x: 320, y: 92 }, files: { x: 320, y: 192 }, project: { x: 468, y: 142 } },
  projectW: 148,
  dock: [{ x: 12, y: 288 }, { x: 222, y: 288 }, { x: 432, y: 288 }],
  dockW: 196,
  dockH: 96,
};

const TALL: Layout = {
  id: 't',
  w: 360,
  h: 668,
  wide: false,
  lane: { y: 44, h: 296 },
  node: { w: 150, h: 40 },
  pos: { vars: { x: 105, y: 84 }, funcs: { x: 16, y: 150 }, loops: { x: 194, y: 150 }, lists: { x: 16, y: 216 }, files: { x: 194, y: 216 }, project: { x: 105, y: 284 } },
  projectW: 150,
  dock: [{ x: 16, y: 352 }, { x: 16, y: 456 }, { x: 16, y: 560 }],
  dockW: 328,
  dockH: 96,
};

const REQ: Array<[NodeId, NodeId]> = [
  ['vars', 'funcs'],
  ['vars', 'loops'],
  ['funcs', 'lists'],
  ['loops', 'lists'],
  ['loops', 'files'],
];
const PATH: Array<[NodeId, NodeId]> = [
  ['vars', 'funcs'],
  ['funcs', 'lists'],
];

const at = (n: number, until?: number): CSSProperties =>
  ({ '--at': n, ...(until ? { '--until': until } : {}) }) as CSSProperties;

function nodeBox(L: Layout, id: NodeId) {
  const p = L.pos[id];
  return { ...p, w: id === 'project' ? L.projectW : L.node.w, h: id === 'project' ? 44 : L.node.h };
}

function edgePath(L: Layout, a: NodeId, b: NodeId) {
  const A = nodeBox(L, a);
  const B = nodeBox(L, b);
  if (L.wide) {
    const x1 = A.x + A.w;
    const y1 = A.y + A.h / 2;
    const x2 = B.x;
    const y2 = B.y + B.h / 2;
    const m = (x1 + x2) / 2;
    return `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
  }
  const x1 = A.x + A.w / 2;
  const y1 = A.y + A.h;
  const x2 = B.x + B.w / 2;
  const y2 = B.y;
  const m = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${m} ${x2} ${m} ${x2} ${y2}`;
}

type Glyph = 'ready' | 'todo' | 'learning' | 'known';

function GlyphMark({ kind, cx, cy }: { kind: Glyph; cx: number; cy: number }) {
  if (kind === 'known') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={6} fill="var(--color-fg)" />
        <path d={`M${cx - 2.6} ${cy} l2 2 l3.2 -3.8`} stroke="var(--color-bg)" strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  if (kind === 'learning') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={5.5} fill="none" stroke="var(--color-fg)" strokeWidth={1.3} />
        <path d={`M${cx} ${cy - 5.5} a5.5 5.5 0 0 0 0 11 z`} fill="var(--color-fg)" />
      </g>
    );
  }
  if (kind === 'ready') {
    return (
      <g>
        <circle cx={cx} cy={cy} r={5.5} fill="none" stroke="var(--color-muted-fg)" strokeWidth={1.3} />
        <circle cx={cx} cy={cy} r={2.6} fill="var(--color-signal)" className="mk-pulse" />
      </g>
    );
  }
  return <circle cx={cx} cy={cy} r={5.5} fill="none" stroke="var(--color-muted-fg)" strokeWidth={1.3} strokeDasharray="2.2 2" />;
}

function Layer({ at: a, until, children }: { at: number; until?: number; children: ReactNode }) {
  return (
    <g className="mk-vis" style={at(a, until)}>
      {children}
    </g>
  );
}

function TopicNode({ L, id, title, sub, appear, glyphs }: { L: Layout; id: NodeId; title: string; sub: string; appear: number; glyphs: Array<{ kind: Glyph; at: number; until?: number }> }) {
  const b = nodeBox(L, id);
  return (
    <g transform={`translate(${b.x} ${b.y})`}>
      <g className="mk-vis mk-pop" style={at(appear)}>
        <rect width={b.w} height={b.h} rx={9} fill="var(--color-surface)" stroke="var(--color-border)" />
        <text x={30} y={L.wide ? 20 : 17} className="mk-sans" fontSize={12.5} fontWeight={600} fill="var(--color-fg)">
          {title}
        </text>
        <text x={30} y={L.wide ? 33 : 30} className="mk-mono" fontSize={7.5} fill="var(--color-muted-fg)">
          {sub}
        </text>
        {glyphs.map((g) => (
          <Layer key={g.kind + g.at} at={g.at} until={g.until}>
            <GlyphMark kind={g.kind} cx={16} cy={b.h / 2} />
          </Layer>
        ))}
      </g>
    </g>
  );
}

function Scene({ L }: { L: Layout }) {
  const mk = (s: string) => `${L.id}-${s}`;
  const v = nodeBox(L, 'vars');
  const proj = nodeBox(L, 'project');
  const dock = L.dock;
  const dw = L.dockW;
  const dh = L.dockH;
  const lanePad = 12;
  return (
    <svg className={`mk-scene ${L.wide ? 'mk-scene-wide' : 'mk-scene-tall'}`} viewBox={`0 0 ${L.w} ${L.h}`} aria-hidden="true" focusable="false">
      <defs>
        <marker id={mk('arrow')} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M1 1 L7 4 L1 7" fill="none" stroke="var(--color-muted-fg)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>
      {/* App chrome */}
      <rect x={0.5} y={0.5} width={L.w - 1} height={L.h - 1} rx={14} fill="var(--color-surface)" stroke="var(--color-border)" />
      <text x={16} y={24} className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
        Waypoint / Map
      </text>
      <text x={L.w - 16} y={24} textAnchor="end" className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
        Space: Python
      </text>
      <line x1={0} x2={L.w} y1={36} y2={36} stroke="var(--color-border)" />

      {/* Lane */}
      <rect x={8} y={L.lane.y} width={L.w - 16} height={L.lane.h} rx={12} fill="var(--color-bg)" stroke="var(--color-border)" />
      <text x={22} y={L.lane.y + 18} className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
        Lane · Python basics
      </text>
      <Layer at={3}>
        <text x={L.w - 22} y={L.lane.y + 18} textAnchor="end" className="mk-mono" fontSize={8.5} fill="var(--color-fg)">
          Path · 3 steps
        </text>
      </Layer>

      {/* Prerequisite lines */}
      {REQ.map(([a, b]) => (
        <path key={a + b} d={edgePath(L, a, b)} pathLength={1} fill="none" stroke="var(--color-muted-fg)" strokeWidth={1.3} markerEnd={`url(#${mk('arrow')})`} className="mk-vis mk-draw" style={at(2)} />
      ))}
      {/* Highlighted path */}
      {PATH.map(([a, b]) => (
        <path key={`p${a}${b}`} d={edgePath(L, a, b)} pathLength={1} fill="none" stroke="var(--color-fg)" strokeWidth={2.6} strokeLinecap="round" className="mk-vis mk-draw" style={at(3)} />
      ))}
      {/* Project lines */}
      {(['lists', 'files'] as NodeId[]).map((s) => (
        <path key={`j${s}`} d={edgePath(L, s, 'project')} fill="none" stroke="var(--color-signal)" strokeWidth={1.5} strokeDasharray="4 3" className="mk-vis" style={at(6)} />
      ))}

      {/* Wide-only links from the practice and note cards up to the topic */}
      {L.wide && (
        <>
          <path d={`M60 ${dock[0].y} V${v.y + v.h}`} fill="none" stroke="var(--color-signal)" strokeWidth={1.3} strokeDasharray="3 3" className="mk-vis" style={at(4)} />
          <path d={`M${dock[1].x + 60} ${dock[1].y} V258 H100 V${v.y + v.h}`} fill="none" stroke="var(--color-info)" strokeWidth={1.3} strokeDasharray="3 3" className="mk-vis" style={at(5)} />
        </>
      )}

      {/* Topic nodes */}
      <TopicNode L={L} id="vars" title="Variables" sub="Ready to start" appear={1} glyphs={[{ kind: 'ready', at: 1, until: 5 }, { kind: 'known', at: 5 }]} />
      <TopicNode L={L} id="funcs" title="Functions" sub="To learn" appear={2} glyphs={[{ kind: 'todo', at: 2, until: 6 }, { kind: 'learning', at: 6 }]} />
      <TopicNode L={L} id="loops" title="Loops" sub="To learn" appear={2} glyphs={[{ kind: 'todo', at: 2 }]} />
      <TopicNode L={L} id="lists" title="Lists" sub="To learn" appear={2} glyphs={[{ kind: 'todo', at: 2 }]} />
      <TopicNode L={L} id="files" title="Files" sub="To learn" appear={2} glyphs={[{ kind: 'todo', at: 2 }]} />

      {/* Rings that mark the chosen path */}
      {(['vars', 'funcs', 'lists'] as NodeId[]).map((id) => {
        const b = nodeBox(L, id);
        return <rect key={`r${id}`} x={b.x - 3} y={b.y - 3} width={b.w + 6} height={b.h + 6} rx={11} fill="none" stroke="var(--color-fg)" strokeWidth={1.6} className="mk-vis mk-ring" style={at(3)} />;
      })}

      {/* Step 1 pointer */}
      <Layer at={1} until={2}>
        <text x={v.x + v.w + 10} y={v.y + v.h / 2 + 3} className="mk-mono" fontSize={8.5} fontWeight={600} fill="var(--color-signal)">
          Start here
        </text>
      </Layer>

      {/* Note badge on the topic */}
      <g transform={`translate(${v.x + v.w - 40} ${v.y - 8})`}>
        <g className="mk-vis mk-pop" style={at(5)}>
          <rect width={46} height={15} rx={7.5} fill="var(--color-fg)" />
          <text x={23} y={10.4} textAnchor="middle" className="mk-mono" fontSize={7.5} fill="var(--color-accent-fg)">
            1 note
          </text>
        </g>
      </g>

      {/* Project that emerges */}
      <g transform={`translate(${proj.x} ${proj.y})`}>
        <g className="mk-vis mk-pop" style={at(6)}>
          <rect x={-lanePad / 4} y={-3} width={proj.w + 3} height={proj.h + 6} rx={12} fill="none" stroke="var(--color-signal)" strokeWidth={1.2} strokeDasharray="3 3" />
          <rect width={proj.w} height={proj.h} rx={9} fill="var(--color-surface)" stroke="var(--color-fg)" strokeWidth={1.4} />
          <text x={14} y={19} className="mk-mono" fontSize={7.5} fill="var(--color-signal)" fontWeight={600}>
            Project
          </text>
          <text x={14} y={34} className="mk-sans" fontSize={12.5} fontWeight={600} fill="var(--color-fg)">
            Habit tracker
          </text>
        </g>
      </g>

      {/* Dock: practice, note, AI */}
      <g transform={`translate(${dock[0].x} ${dock[0].y})`}>
        <g className="mk-vis mk-pop mk-float" style={at(4)}>
          <rect width={dw} height={dh} rx={11} fill="var(--color-surface)" stroke="var(--color-border)" />
          <circle cx={16} cy={18} r={3.5} fill="var(--color-signal)" className="mk-pulse" />
          <text x={26} y={21} className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
            Practice · 15 min
          </text>
          <text x={14} y={44} className="mk-sans" fontSize={12.5} fontWeight={600} fill="var(--color-fg)">
            Write 3 small programs
          </text>
          <text x={14} y={60} className="mk-sans" fontSize={10.5} fill="var(--color-muted-fg)">
            Store and print values. Variables.
          </text>
          <rect x={14} y={76} width={dw - 28} height={4} rx={2} fill="var(--color-muted)" />
          <rect x={14} y={76} width={(dw - 28) * 0.4} height={4} rx={2} fill="var(--color-fg)" className="mk-bar" style={at(4)} />
          <rect x={dw - 62} y={9} width={48} height={18} rx={9} fill="var(--color-fg)" />
          <text x={dw - 38} y={21} textAnchor="middle" className="mk-sans" fontSize={9.5} fontWeight={600} fill="var(--color-accent-fg)">
            Start
          </text>
        </g>
      </g>

      <g transform={`translate(${dock[1].x} ${dock[1].y})`}>
        <g className="mk-vis mk-pop mk-float" style={{ ...at(5), animationDelay: '-2s' }}>
          <rect width={dw} height={dh} rx={11} fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x={14} y={21} className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
            Note
          </text>
          <text x={14} y={44} className="mk-sans" fontSize={12.5} fontWeight={600} fill="var(--color-fg)">
            Variables, in my words
          </text>
          <text x={14} y={60} className="mk-sans" fontSize={10.5} fill="var(--color-muted-fg)">
            A name that points to a value.
          </text>
          <rect x={14} y={70} width={78} height={17} rx={8.5} fill="none" stroke="var(--color-info)" />
          <text x={53} y={82} textAnchor="middle" className="mk-mono" fontSize={8.5} fill="var(--color-info)" style={{ textTransform: 'none' }}>
            [[Variables]]
          </text>
        </g>
      </g>

      <g transform={`translate(${dock[2].x} ${dock[2].y})`}>
        <g className="mk-vis mk-pop mk-float" style={{ ...at(4), animationDelay: '-4s' }}>
          <rect width={dw} height={dh} rx={11} fill="var(--color-muted)" stroke="var(--color-border)" />
          <path d="M16 15 l1.6 3.6 3.6 1.6 -3.6 1.6 -1.6 3.6 -1.6 -3.6 -3.6 -1.6 3.6 -1.6 z" fill="var(--color-signal)" />
          <text x={30} y={25} className="mk-mono" fontSize={8.5} fill="var(--color-muted-fg)">
            AI companion · optional
          </text>
          <g className="mk-vis" style={at(4, 6)}>
            <text x={14} y={50} className="mk-sans" fontSize={11.5} fontWeight={600} fill="var(--color-fg)">
              Stuck on variables?
            </text>
            <text x={14} y={66} className="mk-sans" fontSize={10.5} fill="var(--color-muted-fg)">
              Ask for another explanation.
            </text>
          </g>
          <g className="mk-vis" style={at(6)}>
            <text x={14} y={50} className="mk-sans" fontSize={11.5} fontWeight={600} fill="var(--color-fg)">
              Plan the first steps?
            </text>
            <text x={14} y={66} className="mk-sans" fontSize={10.5} fill="var(--color-muted-fg)">
              You review it before it is saved.
            </text>
          </g>
          <rect x={14} y={76} width={dw - 28} height={10} rx={5} fill="var(--color-surface)" stroke="var(--color-border)" />
        </g>
      </g>
    </svg>
  );
}

export function HeroVisual() {
  // Server and no-JS state: the fully composed final frame. Motion only starts after mount.
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState<number>(STEP_COUNT);
  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const apply = () => {
      if (mq?.matches) {
        setPlaying(false);
        setStep(STEP_COUNT);
      } else {
        setPlaying(true);
        setStep(1);
      }
    };
    apply();
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    const t = window.setTimeout(() => setStep((s) => (s % STEP_COUNT) + 1), STEP_MS);
    return () => window.clearTimeout(t);
  }, [playing, inView, step]);

  return (
    <figure ref={rootRef} className="relative m-0" data-mode={playing ? 'play' : 'static'} data-step={step} data-testid="hero-visual">
      <div className="mk-window" style={{ '--step': step } as CSSProperties}>
        <Scene L={WIDE} />
        <Scene L={TALL} />
      </div>
      <figcaption className="mt-4">
        <div className="mk-caption-bar flex items-start gap-3">
          <span className="mt-0.5 shrink-0 font-mono text-label text-muted-fg" aria-hidden="true">
            {String(step).padStart(2, '0')} / {String(STEP_COUNT).padStart(2, '0')}
          </span>
          <p key={step} className={`min-h-[2.75rem] text-small font-medium leading-snug text-fg sm:min-h-0 ${playing ? 'mk-caption-text' : ''}`} aria-hidden="true">
            {HERO_STEPS[step - 1]}
          </p>
        </div>
        <div className="mk-caption-bar mt-3 flex gap-1.5" role="group" aria-label="Choose a step of the illustration">
          {HERO_STEPS.map((text, i) => {
            const n = i + 1;
            const active = n === step;
            return (
              <button
                key={text}
                type="button"
                onClick={() => {
                  setPlaying(true);
                  setStep(n);
                }}
                aria-label={`Show step ${n}: ${text}`}
                aria-current={active ? 'step' : undefined}
                className="group relative h-6 flex-1 rounded-sm"
              >
                <span className="absolute inset-x-0 top-1/2 block h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-border">
                  <span className={`block h-full origin-left rounded-full bg-fg ${active ? (playing ? 'mk-tick-fill' : '') : n < step ? '' : 'scale-x-0'}`} style={{ ['--mk-step-ms' as string]: `${STEP_MS}ms` }} />
                </span>
              </button>
            );
          })}
        </div>
        <ol className="mk-steplist mt-1 space-y-2 text-small text-fg" aria-label="The story the illustration tells">
          {HERO_STEPS.map((text, i) => (
            <li key={text} className="flex gap-3">
              <span className="font-mono text-label text-muted-fg">{String(i + 1).padStart(2, '0')}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 font-mono text-micro uppercase tracking-[0.1em] text-muted-fg">Illustration of the Waypoint map, not a recording</p>
      </figcaption>
    </figure>
  );
}

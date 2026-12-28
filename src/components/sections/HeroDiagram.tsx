import { sections, SHEET_TOTAL } from "@/config/sections";

/**
 * Decorative hero illustration drawn to look like a pencil sketch on paper: wobbly double-stroked
 * lines, a handwriting font, tilted labels. Static SVG (the wobble is generated from a fixed seed,
 * so server and client render identically). Hidden from assistive tech.
 */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One slightly bent, slightly overshooting pencil stroke. */
function stroke(x1: number, y1: number, x2: number, y2: number, seed: number, over = 2.5) {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 2.4;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bend = (r() - 0.5) * Math.min(6, len * 0.05);
  const mx = (x1 + x2) / 2 - uy * bend;
  const my = (y1 + y2) / 2 + ux * bend;
  return `M${(x1 - ux * over + j()).toFixed(1)} ${(y1 - uy * over + j()).toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 + ux * over + j()).toFixed(1)} ${(y2 + uy * over + j()).toFixed(1)}`;
}

/** Draws the same line twice with different wobble, like going over it in pencil. */
function Pencil({
  x1,
  y1,
  x2,
  y2,
  seed,
  width = 1.3,
  color = "var(--color-pencil)",
  dash,
  over,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  seed: number;
  width?: number;
  color?: string;
  dash?: string | undefined;
  over?: number | undefined;
}) {
  return (
    <>
      <path
        d={stroke(x1, y1, x2, y2, seed, over)}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dash}
      />
      <path
        d={stroke(x1, y1, x2, y2, seed + 101, over)}
        fill="none"
        stroke={color}
        strokeWidth={width * 0.6}
        strokeLinecap="round"
        strokeDasharray={dash}
        opacity="0.55"
      />
    </>
  );
}

function Box({
  x,
  y,
  w,
  h,
  seed,
  fill,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
  fill?: string;
}) {
  return (
    <g>
      {fill && <rect x={x} y={y} width={w} height={h} fill={fill} />}
      <Pencil x1={x} y1={y} x2={x + w} y2={y} seed={seed} />
      <Pencil x1={x + w} y1={y} x2={x + w} y2={y + h} seed={seed + 1} />
      <Pencil x1={x + w} y1={y + h} x2={x} y2={y + h} seed={seed + 2} />
      <Pencil x1={x} y1={y + h} x2={x} y2={y} seed={seed + 3} />
    </g>
  );
}

function Diamond({
  cx,
  cy,
  r,
  seed,
  filled,
}: {
  cx: number;
  cy: number;
  r: number;
  seed: number;
  filled?: boolean;
}) {
  const c = filled ? "var(--color-accent)" : "var(--color-pencil)";
  return (
    <g>
      {filled && (
        <path
          d={`M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`}
          fill="var(--color-accent)"
          opacity="0.85"
        />
      )}
      <Pencil
        x1={cx}
        y1={cy - r}
        x2={cx + r}
        y2={cy}
        seed={seed}
        color={c}
        width={1.5}
        over={1.5}
      />
      <Pencil
        x1={cx + r}
        y1={cy}
        x2={cx}
        y2={cy + r}
        seed={seed + 1}
        color={c}
        width={1.5}
        over={1.5}
      />
      <Pencil
        x1={cx}
        y1={cy + r}
        x2={cx - r}
        y2={cy}
        seed={seed + 2}
        color={c}
        width={1.5}
        over={1.5}
      />
      <Pencil
        x1={cx - r}
        y1={cy}
        x2={cx}
        y2={cy - r}
        seed={seed + 3}
        color={c}
        width={1.5}
        over={1.5}
      />
    </g>
  );
}

const SPINE_TOP = 50;
const SPINE_BOTTOM = 430;
const FIRST_NODE = 75;
const NODE_GAP = (SPINE_BOTTOM - 20 - FIRST_NODE) / (sections.length - 1);
const TILTS = [-2, 1.5, -1, 2, -1.5, 1];

const nodes = sections.map((section, i) => ({
  y: FIRST_NODE + i * NODE_GAP,
  label: section.label.toLowerCase(),
  side: i % 2 === 0 ? "r" : "l",
  tilt: TILTS[i % TILTS.length] ?? 0,
}));

const hand = { fontFamily: "var(--font-hand)", fontWeight: 500 } as const;

export function HeroDiagram() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full max-w-[460px] -rotate-[0.8deg] border border-line-soft bg-[var(--color-paper)] p-2 shadow-[0_1px_0_var(--color-line-20),0_10px_28px_-18px_rgba(0,0,0,0.35)]"
    >
      {/* two strips of masking tape */}
      <span className="absolute -top-3 left-6 h-5 w-16 -rotate-6 bg-accent-10 opacity-90 ring-1 ring-line-soft" />
      <span className="absolute -top-3 right-8 h-5 w-14 rotate-3 bg-accent-10 opacity-90 ring-1 ring-line-soft" />

      <svg viewBox="0 0 520 560" focusable="false" className="block h-auto w-full">
        <defs>
          {/* a tiny extra wobble so no stroke is ever perfectly smooth */}
          <filter id="pencil" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="2"
              seed="7"
              result="n"
            />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
          </filter>
        </defs>

        <g filter="url(#pencil)">
          {/* margin dimension line */}
          <Pencil
            x1={48}
            y1={50}
            x2={48}
            y2={430}
            seed={11}
            dash="2 7"
            width={1.1}
            color="var(--color-pencil-soft)"
          />
          <Pencil x1={40} y1={50} x2={56} y2={50} seed={12} width={1.1} />
          <Pencil x1={40} y1={430} x2={56} y2={430} seed={13} width={1.1} />

          {/* the spine */}
          <Pencil x1={260} y1={50} x2={260} y2={430} seed={21} width={1.6} />
          <Pencil
            x1={258}
            y1={50}
            x2={258}
            y2={170}
            seed={22}
            width={3.4}
            color="var(--color-accent)"
            over={0}
          />

          {nodes.map((n, i) => {
            const right = n.side === "r";
            const bx = right ? 372 : 108;
            const lineEnd = right ? bx : bx + 40;
            return (
              <g key={n.label}>
                <Pencil
                  x1={260}
                  y1={n.y}
                  x2={lineEnd}
                  y2={n.y + (i % 2 ? 2 : -2)}
                  seed={30 + i * 7}
                  dash={i === 0 ? undefined : "7 6"}
                  width={1.1}
                />
                <Box
                  x={bx}
                  y={n.y - 17}
                  w={40}
                  h={34}
                  seed={40 + i * 9}
                  fill="var(--color-paper)"
                />
                <Diamond cx={260} cy={n.y} r={11} seed={60 + i * 5} filled={i === 0} />
              </g>
            );
          })}
        </g>

        {/* handwriting is drawn outside the wobble filter so it stays crisp and readable */}
        {nodes.map((n, i) => {
          const right = n.side === "r";
          const bx = right ? 372 : 108;
          return (
            <g key={`t-${n.label}`}>
              <text
                x={bx + 20}
                y={n.y + 7}
                textAnchor="middle"
                fill="var(--color-pencil)"
                style={{ ...hand, fontSize: 22, fontWeight: 600 }}
                transform={`rotate(${n.tilt} ${bx + 20} ${n.y})`}
              >
                {String(i + 1).padStart(2, "0")}
              </text>
              <text
                x={right ? bx + 52 : bx - 12}
                y={n.y + 6}
                textAnchor={right ? "start" : "end"}
                fill="var(--color-pencil)"
                style={{ ...hand, fontSize: 24 }}
                transform={`rotate(${n.tilt} ${right ? bx + 52 : bx - 12} ${n.y})`}
              >
                {n.label}
              </text>
            </g>
          );
        })}

        <text
          x="30"
          y="240"
          transform="rotate(-90 30 240)"
          textAnchor="middle"
          fill="var(--color-pencil-soft)"
          style={{ ...hand, fontSize: 20 }}
        >
          section A–A
        </text>

        {/* a hand-written note with an arrow */}
        <text
          x="300"
          y="38"
          fill="var(--color-accent-text)"
          style={{ ...hand, fontSize: 24 }}
          transform="rotate(-3 300 38)"
        >
          you are here
        </text>
        <g filter="url(#pencil)">
          <path
            d="M296 34 Q 282 44 272 62"
            fill="none"
            stroke="var(--color-accent-text)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M270 52 L271 64 L282 60"
            fill="none"
            stroke="var(--color-accent-text)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* title block, sketched */}
        <g filter="url(#pencil)">
          <Box x={110} y={456} w={300} h={84} seed={200} />
          <Pencil x1={260} y1={456} x2={260} y2={540} seed={210} width={1.1} />
          <Pencil x1={110} y1={498} x2={410} y2={498} seed={211} width={1.1} />
        </g>
        {(
          [
            ["project", "portfolio", 122, 474],
            ["drawn by", "A. Rai", 272, 474],
            ["sheet", `01 / ${SHEET_TOTAL}`, 122, 516],
            ["rev", "A", 272, 516],
          ] as const
        ).map(([k, v, x, y]) => (
          <g key={k}>
            <text x={x} y={y} fill="var(--color-pencil-soft)" style={{ ...hand, fontSize: 18 }}>
              {k}
            </text>
            <text
              x={x}
              y={y + 19}
              fill="var(--color-pencil)"
              style={{ ...hand, fontSize: 24, fontWeight: 600 }}
            >
              {v}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

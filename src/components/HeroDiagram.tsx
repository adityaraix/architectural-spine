/**
 * Decorative drafting illustration for the hero: a vertical "spine" with five nodes that mirror
 * the page sections. Static SVG, no motion, hidden from assistive tech.
 */
const nodes = [
  { y: 40, label: "INTRO", side: "r" },
  { y: 120, label: "WORK", side: "l" },
  { y: 200, label: "CAPABILITIES", side: "r" },
  { y: 280, label: "EXPERIENCE", side: "l" },
  { y: 360, label: "CONTACT", side: "r" },
] as const;

export function HeroDiagram() {
  return (
    <svg
      viewBox="-90 0 540 400"
      aria-hidden="true"
      focusable="false"
      className="h-auto w-full max-w-[440px] text-foreground"
    >
      {/* dimension ticks */}
      <g stroke="var(--color-line-40)" strokeWidth="1">
        <path d="M20 20V380" strokeDasharray="2 5" />
        <path d="M14 20H26M14 380H26" />
      </g>
      <text
        x="8"
        y="200"
        transform="rotate(-90 8 200)"
        textAnchor="middle"
        fill="var(--color-text-tertiary)"
        style={{ font: "400 11px var(--font-mono)", letterSpacing: "0.08em" }}
      >
        SECTION A-A
      </text>

      {/* the spine */}
      <path d="M180 20V380" stroke="var(--color-line)" strokeWidth="1.25" />
      <path d="M180 20V150" stroke="var(--color-accent)" strokeWidth="2.5" />

      {nodes.map((n, i) => {
        const r = n.side === "r";
        const x2 = r ? 290 : 70;
        return (
          <g key={n.label}>
            <path
              d={`M180 ${n.y}H${x2}`}
              stroke="var(--color-line-40)"
              strokeWidth="1"
              strokeDasharray={i === 0 ? undefined : "3 4"}
            />
            <rect
              x={x2 - (r ? 0 : 36)}
              y={n.y - 14}
              width="36"
              height="28"
              fill="var(--color-bg)"
              stroke="var(--color-line)"
              strokeWidth="1"
            />
            <text
              x={x2 + (r ? 18 : -18)}
              y={n.y + 4}
              textAnchor="middle"
              fill="var(--color-text-primary)"
              style={{ font: "500 12px var(--font-mono)" }}
            >
              {String(i + 1).padStart(2, "0")}
            </text>
            <text
              x={r ? x2 + 44 : x2 - 44}
              y={n.y + 4}
              textAnchor={r ? "start" : "end"}
              fill="var(--color-text-secondary)"
              style={{ font: "400 11px var(--font-mono)", letterSpacing: "0.08em" }}
            >
              {n.label}
            </text>
            <rect
              x="172"
              y={n.y - 8}
              width="16"
              height="16"
              transform={`rotate(45 180 ${n.y})`}
              fill={i === 0 ? "var(--color-accent)" : "var(--color-bg)"}
              stroke={i === 0 ? "var(--color-accent)" : "var(--color-line)"}
              strokeWidth="1.25"
            />
          </g>
        );
      })}
    </svg>
  );
}

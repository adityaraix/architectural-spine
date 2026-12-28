import { useId } from "react";
import type { DiagramSpec } from "@/data/caseStudies";

/**
 * A drafting-style architecture diagram: square boxes, hairline connectors, mono labels.
 * Wide diagrams scroll sideways on small screens instead of shrinking the text.
 */
export function Diagram({ spec, label }: { spec: DiagramSpec; label: string }) {
  const uid = useId();
  const arrow = `${uid}-arrow`;
  const arrowStart = `${uid}-arrow-start`;

  return (
    <figure className="m-0">
      <div
        // Scrollable region must be focusable so keyboard users can reach the overflow.
        tabIndex={0}
        role="group"
        aria-label={`${label} (scrolls sideways on small screens)`}
        className="reg-marks overflow-x-auto border border-hairline bg-surface p-3 md:p-6"
      >
        <svg
          viewBox={`0 0 ${spec.width} ${spec.height}`}
          role="img"
          aria-label={label}
          className="mx-auto block h-auto w-full min-w-[800px] max-w-[900px]"
        >
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0 0 L10 5 L0 10 z" fill="var(--color-line)" />
            </marker>
            <marker
              id={arrowStart}
              viewBox="0 0 10 10"
              refX="1"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M10 0 L0 5 L10 10 z" fill="var(--color-line)" />
            </marker>
          </defs>

          {spec.edges.map((e, i) => {
            const d = e.points.map(([x, y], j) => `${j === 0 ? "M" : "L"}${x} ${y}`).join(" ");
            return (
              <g key={i}>
                <path
                  d={d}
                  fill="none"
                  stroke="var(--color-line)"
                  strokeWidth="1"
                  markerEnd={`url(#${arrow})`}
                  markerStart={e.both ? `url(#${arrowStart})` : undefined}
                />
                {e.label && e.at && (
                  <text
                    x={e.at[0]}
                    y={e.at[1]}
                    textAnchor={
                      e.points.every(([x]) => x === e.points[0]?.[0]) ? "start" : "middle"
                    }
                    fill="var(--color-text-secondary)"
                    style={{ font: "500 11px var(--font-mono)", letterSpacing: "0.04em" }}
                    paintOrder="stroke"
                    stroke="var(--color-surface)"
                    strokeWidth="4"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}

          {spec.nodes.map((n) => (
            <g key={n.id}>
              <rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                fill="var(--color-bg)"
                stroke="var(--color-line)"
                strokeWidth="1"
              />
              <text
                x={n.x + n.w / 2}
                y={n.y + (n.sub ? 24 : n.h / 2 + 4)}
                textAnchor="middle"
                fill="var(--color-text-primary)"
                style={{ font: "500 13px var(--font-sans)" }}
              >
                {n.label}
              </text>
              {n.sub && (
                <text
                  x={n.x + n.w / 2}
                  y={n.y + 42}
                  textAnchor="middle"
                  fill="var(--color-text-secondary)"
                  style={{ font: "400 11px var(--font-mono)" }}
                >
                  {n.sub}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="mt-4">
        <p className="label-mono text-secondary-foreground">Diagram in words</p>
        <ul className="mt-2 max-w-[720px] space-y-2 text-[14px] text-secondary-foreground md:text-[15px]">
          {spec.inWords.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

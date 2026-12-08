'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { flowToMermaid, layoutFlow, toFence, wrapLabel, type FlowBlock } from '@/lib/blocks';
import { NODE_H, NODE_W } from '@/lib/graph-layout';
import { useBlockConcepts } from './block-context';
import { CopyButton } from './copy-button';

/**
 * A flow drawn from data: steps in boxes, arrows between them, optional words on the arrows. A step whose
 * label is the name of one of your topics opens that topic when clicked.
 */
export function FlowBlockView({ block }: { block: FlowBlock }) {
  const router = useRouter();
  const concepts = useBlockConcepts();
  const layout = useMemo(() => layoutFlow(block), [block]);
  const byId = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const topicFor = (label: string) => concepts.find((c) => c.title.trim().toLowerCase() === label.trim().toLowerCase());

  return (
    <figure className="my-2 space-y-2 rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="eyebrow">{block.title ?? 'Flow'}</figcaption>
        <div className="flex gap-1.5">
          <CopyButton text={() => flowToMermaid(block)} label="Copy Mermaid" />
          <CopyButton text={() => toFence('flow', block)} label="Copy block" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="img" aria-label={block.title ?? 'Flow diagram'} className="mx-auto block max-w-none">
          <defs>
            <marker id="flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10z" fill="var(--color-muted-fg)" />
            </marker>
          </defs>
          {layout.edges.map((e, i) => {
            const from = byId.get(e.from);
            const to = byId.get(e.to);
            if (!from || !to) return null;
            const forward = to.x > from.x;
            const x1 = forward ? from.x + NODE_W : from.x;
            const x2 = forward ? to.x : to.x + NODE_W;
            const y1 = from.y + NODE_H / 2;
            const y2 = to.y + NODE_H / 2;
            const mid = Math.max(28, Math.abs(x2 - x1) / 2);
            const dir = forward ? 1 : -1;
            return (
              <g key={`${e.from}-${e.to}-${i}`}>
                <path d={`M${x1} ${y1} C${x1 + dir * mid} ${y1} ${x2 - dir * mid} ${y2} ${x2} ${y2}`} fill="none" stroke="var(--color-muted-fg)" strokeWidth={1.3} markerEnd="url(#flow-arrow)" opacity={0.8} />
                {e.label && (
                  <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fill="var(--color-muted-fg)" stroke="var(--color-surface)" strokeWidth={4} paintOrder="stroke" className="text-label">
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
          {layout.nodes.map((n) => {
            const topic = topicFor(n.label);
            const lines = wrapLabel(n.label);
            return (
              <g
                key={n.id}
                role={topic ? 'link' : undefined}
                tabIndex={topic ? 0 : undefined}
                aria-label={topic ? `Open ${n.label}` : undefined}
                onClick={topic ? () => router.push(`/map/${topic.id}`) : undefined}
                onKeyDown={topic ? (ev) => (ev.key === 'Enter' || ev.key === ' ') && router.push(`/map/${topic.id}`) : undefined}
                className={topic ? 'cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--color-fg)] [&:focus-visible>rect]:stroke-2' : undefined}
              >
                <title>{n.label}</title>
                <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx={10} fill="var(--color-surface)" stroke={topic ? 'var(--color-fg)' : 'var(--color-border)'} strokeWidth={1.2} />
                {lines.map((line, li) => (
                  <text key={li} x={n.x + NODE_W / 2} y={n.y + NODE_H / 2 + (li - (lines.length - 1) / 2) * 15} textAnchor="middle" dominantBaseline="central" fill="var(--color-fg)" className="text-small font-medium">
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}

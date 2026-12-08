'use client';

import { compareStats, lineDiff, prettyReply, type Mark } from '@/lib/ai-log';

function Column({ title, subtitle, lines }: { title: string; subtitle?: string; lines: Array<{ text: string; mark: Mark }> }) {
  return (
    <div className="min-w-0 space-y-2">
      <div>
        <p className="text-sm font-medium text-fg">{title}</p>
        {subtitle && <p className="font-mono text-label uppercase tracking-wider text-muted-fg">{subtitle}</p>}
      </div>
      <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-bg p-3 font-mono text-caption leading-relaxed text-fg">
        {lines.map((l, i) => (
          <span key={i} className={`block ${l.mark === 'different' ? 'bg-signal/10' : ''}`}>
            {l.text || ' '}
          </span>
        ))}
      </pre>
    </div>
  );
}

/** Two replies side by side. Lines that differ are tinted, so what each model said differently stands out. */
export function CompareView({ aTitle, aSubtitle, a, bTitle, bSubtitle, b }: { aTitle: string; aSubtitle?: string; a: string; bTitle: string; bSubtitle?: string; b: string }) {
  const left = prettyReply(a);
  const right = prettyReply(b);
  const diff = lineDiff(left, right);
  const stats = compareStats(left, right);
  return (
    <div className="space-y-3">
      <p className="font-mono text-label uppercase tracking-wider text-muted-fg" role="status">
        {stats.identical ? 'Identical replies' : `${stats.sameLines} of ${stats.totalLines[0]} / ${stats.totalLines[1]} lines match`} · {stats.words[0]} vs {stats.words[1]} words
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <Column title={aTitle} subtitle={aSubtitle} lines={diff.left} />
        <Column title={bTitle} subtitle={bSubtitle} lines={diff.right} />
      </div>
    </div>
  );
}

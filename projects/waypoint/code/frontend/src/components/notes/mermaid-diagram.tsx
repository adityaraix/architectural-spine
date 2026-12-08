'use client';

import { useEffect, useId, useState } from 'react';
import { CopyButton } from '@/components/blocks/copy-button';

function prefersDark(): boolean {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr) return attr === 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Renders a ```mermaid block. The library is large, so it is only fetched
 * the first time a note actually contains a diagram. `securityLevel:
 * 'strict'` makes Mermaid sanitise labels, which matters because the SVG
 * is injected as HTML.
 */
export function MermaidDiagram({ source }: { source: string }) {
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSvg(null);
    setError(null);

    import('mermaid')
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: prefersDark() ? 'dark' : 'default' });
        const result = await mermaid.render(id, source);
        if (!cancelled) setSvg(result.svg);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not draw this diagram.');
      });

    return () => {
      cancelled = true;
    };
  }, [id, source]);

  if (error) {
    return (
      <div className="rounded-md border border-danger/40 p-3">
        <p className="mb-2 text-xs text-danger">This diagram has a syntax error.</p>
        <pre className="overflow-x-auto text-xs text-muted-fg">{source}</pre>
      </div>
    );
  }
  if (!svg) return <p className="text-sm text-muted-fg">Drawing diagram...</p>;
  return (
    <figure className="my-2 space-y-2">
      <div className="flex justify-end">
        <CopyButton text={source} label="Copy Mermaid" />
      </div>
      <div className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: svg }} />
    </figure>
  );
}

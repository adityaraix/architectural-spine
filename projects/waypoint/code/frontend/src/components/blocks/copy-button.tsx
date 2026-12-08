'use client';

import { useEffect, useState } from 'react';

/** A small "Copy" action that says "Copied" for a moment. */
export function CopyButton({ text, label }: { text: string | (() => string); label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(typeof text === 'function' ? text() : text);
      setCopied(true);
    } catch {
      setCopied(false); // clipboard blocked: nothing to show, the content is still on screen to select
    }
  }

  return (
    <button type="button" onClick={copy} className="rounded-sm border border-border px-2 py-1 font-mono text-micro uppercase tracking-wider text-muted-fg transition-colors hover:border-fg/50 hover:text-fg">
      {copied ? 'Copied' : label}
    </button>
  );
}

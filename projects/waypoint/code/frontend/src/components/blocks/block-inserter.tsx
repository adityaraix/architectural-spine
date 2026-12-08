'use client';

import { TEMPLATES } from '@/lib/blocks';

const MERMAID = '```mermaid\nflowchart LR\n  A[Start] --> B[Next step]\n```';

const ITEMS: Array<{ key: string; label: string; text: string; hint: string }> = [
  { key: 'flow', label: 'Flow diagram', text: TEMPLATES.flow, hint: 'Steps and arrows, drawn by the app' },
  { key: 'table', label: 'Table', text: TEMPLATES.table, hint: 'Rows and columns' },
  { key: 'mermaid', label: 'Mermaid', text: MERMAID, hint: 'Any Mermaid diagram' },
];

/** Buttons that drop a ready-to-edit block into the text. Each one is valid, so it draws straight away. */
export function BlockInserter({ onInsert }: { onInsert: (text: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Insert a block">
      <span className="text-small text-muted-fg">Insert</span>
      {ITEMS.map((i) => (
        <button key={i.key} type="button" title={i.hint} onClick={() => onInsert(i.text)} className="rounded-md border border-border px-2.5 py-1 text-sm text-fg transition-colors hover:border-fg/50">
          {i.label}
        </button>
      ))}
    </div>
  );
}

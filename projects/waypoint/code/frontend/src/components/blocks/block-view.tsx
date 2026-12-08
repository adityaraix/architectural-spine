'use client';

import { parseBlock } from '@/lib/blocks';
import { FlowBlockView } from './flow-block-view';
import { TableBlockView } from './table-block-view';

/**
 * Draws a ```flow or ```table fence. If it does not fit the rules, it is shown as plain text with the
 * reason, so a bad block is never half-drawn and the text can be fixed.
 */
export function BlockView({ language, source }: { language: 'flow' | 'table'; source: string }) {
  const parsed = parseBlock(language, source);
  if (!parsed.ok) {
    return (
      <div className="my-2 rounded-lg border border-dashed border-border p-3" role="note">
        <p className="mb-2 text-xs text-muted-fg">This {language} block could not be drawn: {parsed.error}</p>
        <pre className="overflow-x-auto text-xs text-muted-fg">{source}</pre>
      </div>
    );
  }
  return parsed.kind === 'flow' ? <FlowBlockView block={parsed.block} /> : <TableBlockView block={parsed.block} />;
}

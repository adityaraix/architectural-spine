'use client';

import { tableToMarkdown, tableToTsv, toFence, type TableBlock } from '@/lib/blocks';
import { CopyButton } from './copy-button';

/** A table drawn from data, with the ways out: Markdown for a note or a README, tab-separated text for a spreadsheet. */
export function TableBlockView({ block }: { block: TableBlock }) {
  return (
    <figure className="my-2 space-y-2 rounded-lg border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="eyebrow">{block.title ?? 'Table'}</figcaption>
        <div className="flex gap-1.5">
          <CopyButton text={() => tableToMarkdown(block)} label="Copy Markdown" />
          <CopyButton text={() => tableToTsv(block)} label="Copy for spreadsheet" />
          <CopyButton text={() => toFence('table', block)} label="Copy block" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {block.columns.map((c, i) => (
                <th key={i} scope="col" className="border-b border-fg/30 px-2.5 py-1.5 text-left text-small font-semibold text-fg">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, ri) => (
              <tr key={ri} className="border-b border-border last:border-0">
                {row.map((cell, ci) => (
                  <td key={ci} className="px-2.5 py-1.5 align-top text-fg">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

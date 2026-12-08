import { z } from 'zod';

/**
 * Structured content blocks: a fenced block whose language is `flow` or `table` and whose body is JSON. The app
 * draws them, so a model supplies data and never UI code. These are the same rules the browser applies when it
 * draws a block (`frontend/src/lib/blocks.ts`); here they clean AI output before it is shown, so a model's
 * mistake becomes plain code instead of a half-drawn diagram.
 */
export const BLOCK_LIMITS = { nodes: 30, edges: 60, label: 60, columns: 8, rows: 40, cell: 200, title: 100 } as const;

const ID = /^[A-Za-z0-9_-]{1,20}$/;
const label = z.string().trim().min(1).max(BLOCK_LIMITS.label);
const title = z.string().max(BLOCK_LIMITS.title).optional();

export const flowSchema = z
  .object({
    title,
    nodes: z.array(z.object({ id: z.string().regex(ID), label })).min(1).max(BLOCK_LIMITS.nodes),
    edges: z.array(z.object({ from: z.string(), to: z.string(), label: z.string().max(BLOCK_LIMITS.label).optional() })).max(BLOCK_LIMITS.edges).default([]),
  })
  .superRefine((flow, ctx) => {
    const ids = new Set<string>();
    for (const n of flow.nodes) {
      if (ids.has(n.id)) ctx.addIssue({ code: 'custom', message: `The id "${n.id}" is used twice.` });
      ids.add(n.id);
    }
    for (const e of flow.edges) if (!ids.has(e.from) || !ids.has(e.to)) ctx.addIssue({ code: 'custom', message: 'Every edge must connect two nodes that exist.' });
  });

export const tableSchema = z
  .object({
    title,
    columns: z.array(z.string().trim().min(1).max(BLOCK_LIMITS.cell)).min(1).max(BLOCK_LIMITS.columns),
    rows: z.array(z.array(z.string().max(BLOCK_LIMITS.cell))).max(BLOCK_LIMITS.rows),
  })
  .superRefine((table, ctx) => {
    for (const [i, row] of table.rows.entries()) if (row.length !== table.columns.length) ctx.addIssue({ code: 'custom', message: `Row ${i + 1} should have ${table.columns.length} cells.` });
  });

/** True if the JSON in a `flow` or `table` fence is a valid block of that kind. */
export function isValidBlock(language: string, source: string): boolean {
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    return false;
  }
  if (language === 'flow') return flowSchema.safeParse(data).success;
  if (language === 'table') return tableSchema.safeParse(data).success;
  return false;
}

const FENCE = /(^|\n)(```|~~~)(flow|table)[ \t]*\n([\s\S]*?)\n\2[ \t]*(?=\n|$)/g;

/**
 * Keeps every valid `flow` and `table` block as it is, and turns an invalid one into an ordinary `json` code
 * block (so nothing is lost, and nothing is drawn wrongly). Returns how many it had to turn back.
 */
export function sanitizeBlocks(markdown: string): { text: string; invalid: number } {
  let invalid = 0;
  const text = markdown.replace(FENCE, (whole, lead: string, fence: string, language: string, body: string) => {
    if (isValidBlock(language, body)) return whole;
    invalid += 1;
    return `${lead}${fence}json\n${body}\n${fence}`;
  });
  return { text, invalid };
}

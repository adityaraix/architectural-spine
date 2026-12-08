/**
 * Structured content blocks. A block is a fenced code block whose language is `flow` or `table` and whose
 * body is JSON; the app draws it, so a model (or a person) supplies DATA, never UI code. Everything here is
 * validated: a block that does not fit is shown as plain text with the reason, never half-drawn.
 *
 * The same rules live on the server (`backend/src/lib/blocks.ts`) to clean AI output before it is shown.
 */
import { layoutMap, NODE_H, NODE_W, type MapConcept, type MapLink } from './graph-layout';

export const LIMITS = {
  nodes: 30,
  edges: 60,
  label: 60,
  columns: 8,
  rows: 40,
  cell: 200,
  title: 100,
} as const;

export interface FlowBlock {
  title?: string;
  nodes: Array<{ id: string; label: string }>;
  edges: Array<{ from: string; to: string; label?: string }>;
}

export interface TableBlock {
  title?: string;
  columns: string[];
  rows: string[][];
}

export type ParsedBlock = { ok: true; kind: 'flow'; block: FlowBlock } | { ok: true; kind: 'table'; block: TableBlock } | { ok: false; kind: string; error: string };

const ID = /^[A-Za-z0-9_-]{1,20}$/;

const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function fail(kind: string, error: string): ParsedBlock {
  return { ok: false, kind, error };
}

function parseFlow(data: Record<string, unknown>): ParsedBlock {
  const { title, nodes, edges } = data;
  if (title !== undefined && !(typeof title === 'string' && title.length <= LIMITS.title)) return fail('flow', 'The title is too long.');
  if (!Array.isArray(nodes) || nodes.length === 0) return fail('flow', 'A flow needs at least one node.');
  if (nodes.length > LIMITS.nodes) return fail('flow', `A flow can have at most ${LIMITS.nodes} nodes.`);
  const ids = new Set<string>();
  const cleanNodes: FlowBlock['nodes'] = [];
  for (const n of nodes) {
    const node = n as { id?: unknown; label?: unknown };
    if (typeof node?.id !== 'string' || !ID.test(node.id)) return fail('flow', 'Each node needs a short id (letters, numbers, - or _).');
    if (!isText(node.label, LIMITS.label)) return fail('flow', `Node "${node.id}" needs a label of up to ${LIMITS.label} characters.`);
    if (ids.has(node.id)) return fail('flow', `The id "${node.id}" is used twice.`);
    ids.add(node.id);
    cleanNodes.push({ id: node.id, label: node.label.trim() });
  }
  const list = edges === undefined ? [] : edges;
  if (!Array.isArray(list)) return fail('flow', 'The edges must be a list.');
  if (list.length > LIMITS.edges) return fail('flow', `A flow can have at most ${LIMITS.edges} edges.`);
  const cleanEdges: FlowBlock['edges'] = [];
  for (const e of list) {
    const edge = e as { from?: unknown; to?: unknown; label?: unknown };
    if (typeof edge?.from !== 'string' || typeof edge?.to !== 'string' || !ids.has(edge.from) || !ids.has(edge.to)) return fail('flow', 'Every edge must connect two nodes that exist.');
    if (edge.label !== undefined && !(typeof edge.label === 'string' && edge.label.length <= LIMITS.label)) return fail('flow', 'An edge label is too long.');
    cleanEdges.push({ from: edge.from, to: edge.to, ...(typeof edge.label === 'string' && edge.label.trim() ? { label: edge.label.trim() } : {}) });
  }
  return { ok: true, kind: 'flow', block: { ...(typeof title === 'string' && title.trim() ? { title: title.trim() } : {}), nodes: cleanNodes, edges: cleanEdges } };
}

function parseTable(data: Record<string, unknown>): ParsedBlock {
  const { title, columns, rows } = data;
  if (title !== undefined && !(typeof title === 'string' && title.length <= LIMITS.title)) return fail('table', 'The title is too long.');
  if (!Array.isArray(columns) || columns.length === 0) return fail('table', 'A table needs at least one column.');
  if (columns.length > LIMITS.columns) return fail('table', `A table can have at most ${LIMITS.columns} columns.`);
  if (!columns.every((c) => isText(c, LIMITS.cell))) return fail('table', 'Every column needs a heading.');
  if (!Array.isArray(rows)) return fail('table', 'The rows must be a list.');
  if (rows.length > LIMITS.rows) return fail('table', `A table can have at most ${LIMITS.rows} rows.`);
  const cleanRows: string[][] = [];
  for (const [i, row] of rows.entries()) {
    if (!Array.isArray(row) || row.length !== columns.length) return fail('table', `Row ${i + 1} should have ${columns.length} cells.`);
    if (!row.every((c) => typeof c === 'string' && c.length <= LIMITS.cell)) return fail('table', `Row ${i + 1} has a cell that is not text, or is too long.`);
    cleanRows.push(row as string[]);
  }
  return { ok: true, kind: 'table', block: { ...(typeof title === 'string' && title.trim() ? { title: title.trim() } : {}), columns: (columns as string[]).map((c) => c.trim()), rows: cleanRows } };
}

/** Reads the JSON inside a ```flow or ```table fence. Anything that does not fit comes back as a plain reason. */
export function parseBlock(language: string, source: string): ParsedBlock {
  if (language !== 'flow' && language !== 'table') return fail(language, 'This is not a block the app draws.');
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    return fail(language, 'The block is not valid JSON.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(language, 'The block should be a JSON object.');
  return language === 'flow' ? parseFlow(data as Record<string, unknown>) : parseTable(data as Record<string, unknown>);
}

// ---------------------------------------------------------------- layout

export interface FlowLayout {
  nodes: Array<{ id: string; label: string; x: number; y: number }>;
  edges: Array<{ from: string; to: string; label?: string }>;
  width: number;
  height: number;
}

const MARGIN = 14;

/**
 * Places a flow's steps left to right, in the order the arrows run. It reuses the map's layout: a step
 * that comes after another sits one column to its right, and a loop is safe.
 */
export function layoutFlow(block: FlowBlock): FlowLayout {
  const concepts: MapConcept[] = block.nodes.map((n) => ({ id: n.id, title: n.label, kind: 'concept', status: null, summary: null }));
  // "to comes after from" is the map's "to builds on from", with the arrow drawn the other way round.
  const links: MapLink[] = block.edges.filter((e) => e.from !== e.to).map((e, i) => ({ id: `e${i}`, fromConceptId: e.to, toConceptId: e.from, type: 'builds_on' }));
  const laid = layoutMap(concepts, links);
  const minY = Math.min(...laid.nodes.map((n) => n.y));
  const maxY = Math.max(...laid.nodes.map((n) => n.y + NODE_H));
  const minX = Math.min(...laid.nodes.map((n) => n.x));
  const maxX = Math.max(...laid.nodes.map((n) => n.x + NODE_W));
  return {
    nodes: laid.nodes.map((n) => ({ id: n.id, label: n.title, x: n.x - minX + MARGIN, y: n.y - minY + MARGIN })),
    edges: block.edges,
    width: maxX - minX + MARGIN * 2,
    height: maxY - minY + MARGIN * 2,
  };
}

// ---------------------------------------------------------------- copy and export

const quote = (text: string) => text.replace(/"/g, "'").replace(/\s+/g, ' ');

/** A Mermaid flowchart of the same flow, to paste anywhere that draws Mermaid. */
export function flowToMermaid(block: FlowBlock): string {
  const lines = ['flowchart LR', ...block.nodes.map((n) => `  ${n.id}["${quote(n.label)}"]`)];
  for (const e of block.edges) lines.push(e.label ? `  ${e.from} -->|${quote(e.label)}| ${e.to}` : `  ${e.from} --> ${e.to}`);
  return lines.join('\n');
}

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');

/** A GitHub-style Markdown table. */
export function tableToMarkdown(block: TableBlock): string {
  const head = `| ${block.columns.map(cell).join(' | ')} |`;
  const rule = `| ${block.columns.map(() => '---').join(' | ')} |`;
  return [head, rule, ...block.rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
}

/** Tab-separated, which pastes straight into a spreadsheet. */
export function tableToTsv(block: TableBlock): string {
  const clean = (t: string) => t.replace(/[\t\r\n]+/g, ' ');
  return [block.columns, ...block.rows].map((r) => r.map(clean).join('\t')).join('\n');
}

/** The block as the fence a note or topic stores. */
export function toFence(kind: 'flow' | 'table', block: FlowBlock | TableBlock): string {
  return `\`\`\`${kind}\n${JSON.stringify(block, null, 2)}\n\`\`\``;
}

/** Starting points for the "Insert" buttons. They are valid, so they draw immediately and are easy to edit. */
export const TEMPLATES: Record<'flow' | 'table', string> = {
  flow: toFence('flow', {
    title: 'How it works',
    nodes: [
      { id: 'start', label: 'Start' },
      { id: 'step', label: 'A step' },
      { id: 'end', label: 'Result' },
    ],
    edges: [
      { from: 'start', to: 'step' },
      { from: 'step', to: 'end', label: 'then' },
    ],
  }),
  table: toFence('table', {
    title: 'Comparison',
    columns: ['Item', 'Notes'],
    rows: [
      ['First', 'What it is'],
      ['Second', 'How it differs'],
    ],
  }),
};

/** Splits a label into at most two short lines for a box, cutting with an ellipsis if it still does not fit. */
export function wrapLabel(label: string, perLine = 24): string[] {
  const words = label.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= perLine || !current) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  const fit = lines.map((l) => (l.length > perLine ? `${l.slice(0, perLine - 1)}…` : l));
  if (fit.length <= 2) return fit;
  return [fit[0], `${fit.slice(1).join(' ').slice(0, perLine - 1)}…`];
}

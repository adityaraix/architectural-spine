interface Linked {
  link: { type: string };
  concept: { title: string };
}

/** The few fields an export needs, so it works on a full topic or on a test fixture. */
export interface ExportableConcept {
  title: string;
  summary: string | null;
  bodyMd: string | null;
  outgoing: Linked[];
  incoming: Linked[];
  resources: Array<{ title: string; url: string | null }>;
}

/**
 * A topic as plain Markdown, so nothing is locked in: its title, one-line summary, your explanation as written
 * (diagrams, code and [[links]] included), and what it connects to.
 */
export function conceptToMarkdown(c: ExportableConcept): string {
  const parts: string[] = [`# ${c.title}`];
  if (c.summary?.trim()) parts.push(`*${c.summary.trim()}*`);
  if (c.bodyMd?.trim()) parts.push(c.bodyMd.trim());

  const names = (list: Linked[], type: string) => list.filter((x) => x.link.type === type).map((x) => `[[${x.concept.title}]]`);
  const lines: string[] = [];
  const add = (label: string, items: string[]) => items.length && lines.push(`- ${label}: ${items.join(', ')}`);
  add('Needs first', names(c.outgoing, 'builds_on'));
  add('Leads to', names(c.incoming, 'builds_on'));
  add('Part of', names(c.outgoing, 'part_of'));
  add('Contains', names(c.incoming, 'part_of'));
  add('Related', [...names(c.outgoing, 'related_to'), ...names(c.incoming, 'related_to')]);
  if (lines.length) parts.push(`## Connections\n\n${lines.join('\n')}`);

  if (c.resources.length) parts.push(`## Resources\n\n${c.resources.map((r) => (r.url ? `- [${r.title}](${r.url})` : `- ${r.title}`)).join('\n')}`);
  return `${parts.join('\n\n')}\n`;
}

/** A file name that is safe on any system. */
export function fileNameFor(title: string, extension = 'md'): string {
  const base = title.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'untitled';
  return `${base}.${extension}`;
}

/**
 * Turns [[Title]] into a markdown link the viewer can recognise. Mirrors
 * backend/src/lib/wikilinks.ts: text inside code fences and inline code is
 * left alone so code samples and Mermaid diagrams keep their `[[`.
 */
const CODE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g;

export type ConceptRef = { id: string; title: string };

export function linkifyWikiLinks(markdown: string, concepts: ConceptRef[]): string {
  const byTitle = new Map(concepts.map((c) => [c.title.toLowerCase(), c.id]));

  return markdown
    .split(CODE)
    .map((part, index) => {
      if (index % 2 === 1) return part; // a code span/fence captured by the split
      return part.replace(/\[\[([^\[\]\n]+?)\]\]/g, (_match, raw: string) => {
        const title = raw.trim().replace(/\s+/g, ' ');
        if (!title) return _match;
        const id = byTitle.get(title.toLowerCase());
        const safe = title.replace(/[\[\]]/g, '');
        return id ? `[${safe}](concept:${id})` : `[${safe}](unresolved:${encodeURIComponent(title)})`;
      });
    })
    .join('');
}

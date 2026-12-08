const MAX_LINKS = 50;
const MAX_TITLE_LENGTH = 200;

/**
 * Removes fenced code blocks and inline code so `[[like this]]` inside code
 * (an array literal, a Mermaid label) isn't mistaken for a concept link.
 */
function stripCode(markdown: string): string {
  return markdown.replace(/```[\s\S]*?(```|$)/g, ' ').replace(/`[^`\n]*`/g, ' ');
}

/** Distinct concept titles referenced as [[Title]], in first-seen order. Case-insensitive de-duplication. */
export function extractWikiLinks(markdown: string): string[] {
  const seen = new Set<string>();
  const titles: string[] = [];

  for (const match of stripCode(markdown).matchAll(/\[\[([^\[\]\n]+?)\]\]/g)) {
    const title = match[1].trim().replace(/\s+/g, ' ');
    if (!title || title.length > MAX_TITLE_LENGTH) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    titles.push(title);
    if (titles.length >= MAX_LINKS) break;
  }

  return titles;
}

/** Tags are lowercase, trimmed, de-duplicated; a leading # is dropped. */
export function normalizeTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim().replace(/^#+/, '').trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out;
}

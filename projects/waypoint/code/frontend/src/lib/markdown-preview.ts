/**
 * Turns Markdown into the plain sentence a person would read as a preview: no code fences, table pipes, quote
 * markers, heading hashes, emphasis stars or link brackets. Used wherever a note is shown as a short excerpt, so
 * a diagram or table does not appear as raw symbols.
 */
export function plainPreview(markdown: string, maxLength = 160): string {
  let text = markdown
    // fenced code and structured blocks (flow, table, mermaid, chord): say what they are instead of showing source
    .replace(/```(\w+)?[\s\S]*?```/g, (_m, lang?: string) => (lang ? ` [${lang === 'mermaid' ? 'diagram' : lang}] ` : ' [code] '))
    .replace(/`([^`]*)`/g, '$1')
    // table rows and separators
    .replace(/^\s*\|?[\s:|-]{3,}\|?\s*$/gm, ' ')
    .replace(/\|/g, ' ')
    // wiki links and links keep their words
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    // headings, quotes, list markers
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    // emphasis
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > maxLength) text = `${text.slice(0, maxLength - 1).trimEnd()}…`;
  return text;
}

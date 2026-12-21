/**
 * Reduces a web page to the text a person would read. This is not a browser:
 * it removes what is clearly not content, turns structure into line breaks,
 * and decodes entities. The output is plain text that goes to a model and is
 * never rendered as HTML, so it only needs to be readable, not sanitised.
 */

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '-', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', copy: '©', reg: '®', trade: '™', bull: '•', middot: '·', laquo: '«', raquo: '»',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED[body.toLowerCase()] ?? match;
  });
}

const MAX_CHARS = 200_000;

const dropBlocks = (html: string, tags: string[]) =>
  tags.reduce((out, tag) => out.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?</${tag}\\s*>`, 'gi'), ' '), html);

export function htmlToText(html: string): { title: string; text: string } {
  const title = decodeEntities(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').replace(/\s+/g, ' ').trim();

  let body = html.slice(0, MAX_CHARS * 4).replace(/<!--[\s\S]*?-->/g, ' ');
  body = dropBlocks(body, ['head', 'script', 'style', 'noscript', 'svg', 'template', 'iframe', 'nav', 'footer', 'aside', 'form', 'button']);

  // The article itself, when the page says which part it is.
  const main = /<(article|main)\b[^>]*>([\s\S]*?)<\/\1\s*>/i.exec(body);
  if (main) body = main[2];

  const text = decodeEntities(
    body
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<\/?(p|div|section|br|tr|h[1-6]|ul|ol|table|blockquote|pre|figure|figcaption|dt|dd)\b[^>]*>/gi, '\n')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/[ \t\f\v ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CHARS);

  return { title, text };
}

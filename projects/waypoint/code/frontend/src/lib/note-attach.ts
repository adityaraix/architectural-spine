const CODE = /```[\s\S]*?(?:```|$)|`[^`\n]*`/g;
const norm = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * True if the note already mentions this topic as [[Topic]], ignoring case,
 * spacing, and anything inside code (the same rules the app uses to resolve
 * links), so attaching twice is harmless.
 */
export function alreadyLinks(bodyMd: string, title: string): boolean {
  const wanted = norm(title);
  for (const match of bodyMd.replace(CODE, '').matchAll(/\[\[([^\[\]\n]+?)\]\]/g)) {
    if (norm(match[1]) === wanted) return true;
  }
  return false;
}

/** The note itself is never copied: attaching just adds a [[link]] to it, so it stays one note, findable from everywhere. */
export function withTopicLink(bodyMd: string, title: string): string {
  return alreadyLinks(bodyMd, title) ? bodyMd : `${bodyMd.trimEnd()}${bodyMd.trim() ? '\n\n' : ''}[[${title}]]`;
}

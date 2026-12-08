/**
 * Reads a lesson out of a reply that is still arriving. The model writes one JSON object; while it is being written
 * this returns whatever is already complete (the summary, and each finished section), so the person can start
 * reading the first section while the rest is still being written. It never throws, and a prefix that is not yet
 * parseable simply yields nothing.
 */

export interface PartialSection {
  heading: string;
  body: string;
}

export interface LessonProgress {
  summary?: string;
  sections: PartialSection[];
}

const isSpace = (c: string | undefined) => c === ' ' || c === '\n' || c === '\r' || c === '\t';

/** The index just after the JSON value that starts at `i`, or -1 if it has not finished arriving. */
function endOfValue(text: string, i: number): number {
  const c = text[i];
  if (c === '"') {
    for (let j = i + 1; j < text.length; j += 1) {
      if (text[j] === '\\') j += 1;
      else if (text[j] === '"') return j + 1;
    }
    return -1;
  }
  if (c === '{' || c === '[') {
    let depth = 0;
    for (let j = i; j < text.length; j += 1) {
      const d = text[j];
      if (d === '"') {
        const end = endOfValue(text, j);
        if (end === -1) return -1;
        j = end - 1;
      } else if (d === '{' || d === '[') depth += 1;
      else if (d === '}' || d === ']') {
        depth -= 1;
        if (depth === 0) return j + 1;
      }
    }
    return -1;
  }
  // a number, true, false or null: complete only once something follows it
  for (let j = i; j < text.length; j += 1) if (text[j] === ',' || text[j] === '}' || text[j] === ']' || isSpace(text[j])) return j;
  return -1;
}

/** The start and end of a top-level value by key; `end` is -1 while it is still arriving. */
function topLevel(text: string, wanted: string): { start: number; end: number } | null {
  let pos = text.indexOf('{');
  if (pos === -1) return null;
  pos += 1;
  for (;;) {
    while (pos < text.length && (isSpace(text[pos]) || text[pos] === ',')) pos += 1;
    if (text[pos] !== '"') return null;
    const keyEnd = endOfValue(text, pos);
    if (keyEnd === -1) return null;
    const key = text.slice(pos + 1, keyEnd - 1);
    pos = keyEnd;
    while (isSpace(text[pos])) pos += 1;
    if (text[pos] !== ':') return null;
    pos += 1;
    while (isSpace(text[pos])) pos += 1;
    if (pos >= text.length) return key === wanted ? { start: pos, end: -1 } : null;
    const end = endOfValue(text, pos);
    if (key === wanted) return { start: pos, end };
    if (end === -1) return null;
    pos = end;
  }
}

export function extractLessonProgress(text: string): LessonProgress {
  const progress: LessonProgress = { sections: [] };
  try {
    const summary = topLevel(text, 'summary');
    if (summary && summary.end !== -1 && text[summary.start] === '"') {
      const value = JSON.parse(text.slice(summary.start, summary.end));
      if (typeof value === 'string' && value.trim()) progress.summary = value;
    }

    const sections = topLevel(text, 'sections');
    if (sections && text[sections.start] === '[') {
      let pos = sections.start + 1;
      for (;;) {
        while (pos < text.length && (isSpace(text[pos]) || text[pos] === ',')) pos += 1;
        if (text[pos] !== '{') break;
        const end = endOfValue(text, pos);
        if (end === -1) break;
        const item = JSON.parse(text.slice(pos, end)) as { heading?: unknown; body?: unknown };
        if (typeof item.heading === 'string' && typeof item.body === 'string' && item.heading.trim() && item.body.trim()) {
          progress.sections.push({ heading: item.heading, body: item.body });
        }
        pos = end;
      }
    }
  } catch {
    // a half-written or odd reply: show what was already complete
  }
  return progress;
}

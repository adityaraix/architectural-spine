export type ByteRange = { start: number; end: number };

/**
 * Parses an HTTP Range header for a file of `size` bytes. Browsers send one
 * to play and seek audio. Returns the inclusive byte range, `null` when the
 * header is absent or not something we serve (the whole file is sent), or
 * `'unsatisfiable'` when it asks for bytes beyond the end.
 */
export function parseRange(header: string | undefined, size: number): ByteRange | null | 'unsatisfiable' {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim()); // a single range only
  if (!match || (match[1] === '' && match[2] === '')) return null;

  let start: number;
  let end: number;
  if (match[1] === '') {
    const suffix = Number(match[2]); // the last N bytes
    if (suffix === 0) return 'unsatisfiable';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (size === 0 || start >= size || start > end) return 'unsatisfiable';
  return { start, end };
}

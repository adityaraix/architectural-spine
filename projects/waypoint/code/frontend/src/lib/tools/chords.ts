/**
 * Guitar chord diagrams. A chord is six values, lowest string first: a fret
 * number, or `null` for a muted string. 0 is an open string.
 */
export type Fingering = Array<number | null>;

export interface ParsedChord {
  name: string;
  frets: Fingering;
}

export const CHORD_LIBRARY: Record<string, Fingering> = {
  E: [0, 2, 2, 1, 0, 0],
  Em: [0, 2, 2, 0, 0, 0],
  E7: [0, 2, 0, 1, 0, 0],
  A: [null, 0, 2, 2, 2, 0],
  Am: [null, 0, 2, 2, 1, 0],
  A7: [null, 0, 2, 0, 2, 0],
  Amaj7: [null, 0, 2, 1, 2, 0],
  D: [null, null, 0, 2, 3, 2],
  Dm: [null, null, 0, 2, 3, 1],
  D7: [null, null, 0, 2, 1, 2],
  G: [3, 2, 0, 0, 0, 3],
  G7: [3, 2, 0, 0, 0, 1],
  C: [null, 3, 2, 0, 1, 0],
  Cmaj7: [null, 3, 2, 0, 0, 0],
  C7: [null, 3, 2, 3, 1, 0],
  F: [1, 3, 3, 2, 1, 1],
  Fmaj7: [null, null, 3, 2, 1, 0],
  B7: [null, 2, 1, 2, 0, 2],
  Bm: [null, 2, 4, 4, 3, 2],
  'F#m': [2, 4, 4, 2, 2, 2],
};

/** Reads a fingering like `x02210`, `x 0 2 2 1 0` or `x-0-2-2-1-0`. Frets above 9 need separators: `x-10-12-12-10-x`. */
export function parseFingering(text: string): Fingering | null {
  const t = text.trim();
  const parts = /[\s-]/.test(t) ? t.split(/[\s-]+/).filter(Boolean) : t.split('');
  if (parts.length !== 6) return null;
  const frets: Fingering = [];
  for (const part of parts) {
    if (/^x$/i.test(part)) frets.push(null);
    else if (/^\d{1,2}$/.test(part) && Number(part) <= 24) frets.push(Number(part));
    else return null;
  }
  return frets;
}

/**
 * One line of a ```chord block: `Am: x02210` (a name and a fingering) or just
 * `Am` (looked up in the library). Anything else is not a chord.
 */
export function parseChordLine(line: string): ParsedChord | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  const colon = trimmed.indexOf(':');
  if (colon === -1) {
    const known = CHORD_LIBRARY[trimmed];
    return known ? { name: trimmed, frets: known } : null;
  }
  const name = trimmed.slice(0, colon).trim().slice(0, 12);
  const frets = parseFingering(trimmed.slice(colon + 1));
  return name && frets ? { name, frets } : null;
}

export function parseChordBlock(source: string): ParsedChord[] {
  return source.split('\n').map(parseChordLine).filter((c): c is ParsedChord => c !== null);
}

export interface ChordLayout {
  /** The fret shown at the top of the diagram: 1 for open-position chords, higher for barre shapes up the neck. */
  baseFret: number;
  /** Number of fret rows drawn. */
  rows: number;
  /** For each string, the row (1-based, from the top) holding a dot, or null. */
  dots: Array<number | null>;
  open: boolean[];
  muted: boolean[];
  /** A barre: the row, and the first and last string it spans. */
  barre: { row: number; from: number; to: number } | null;
}

const ROWS = 5;

/**
 * Works out how to draw a fingering: which fret to start the window at, where
 * the dots go, which strings are open or muted, and whether a barre is needed.
 */
export function layoutChord(frets: Fingering): ChordLayout {
  const fretted = frets.filter((f): f is number => f !== null && f > 0);
  const lowest = fretted.length ? Math.min(...fretted) : 1;
  const highest = fretted.length ? Math.max(...fretted) : 1;
  // Open-position chords fit the first window; anything reaching past it slides the window up.
  const baseFret = highest <= ROWS ? 1 : lowest;

  const dots = frets.map((f) => (f === null || f === 0 ? null : f - baseFret + 1));

  // A barre is the lowest fretted note held across two or more strings, with nothing lower in between.
  let barre: ChordLayout['barre'] = null;
  if (fretted.length > 0) {
    const same = frets.map((f, i) => (f === lowest ? i : -1)).filter((i) => i >= 0);
    if (same.length >= 2) {
      const from = same[0];
      const to = same[same.length - 1];
      const clearBetween = frets.slice(from, to + 1).every((f) => f !== null && f >= lowest);
      if (clearBetween) barre = { row: lowest - baseFret + 1, from, to };
    }
  }

  return {
    baseFret,
    rows: ROWS,
    dots,
    open: frets.map((f) => f === 0),
    muted: frets.map((f) => f === null),
    barre,
  };
}

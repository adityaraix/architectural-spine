/** Notes, scales and the fretboard. Pure, so every rule here has a test. */

export const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export type NoteName = (typeof NOTES)[number];

/** Semitone steps from the root. */
export const SCALES = {
  major: { label: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { label: 'Natural minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  majorPentatonic: { label: 'Major pentatonic', steps: [0, 2, 4, 7, 9] },
  minorPentatonic: { label: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  blues: { label: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
  dorian: { label: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  mixolydian: { label: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
  harmonicMinor: { label: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11] },
} as const;
export type ScaleKey = keyof typeof SCALES;

/** String tunings, lowest string first. Each entry is the open string's note. */
export const TUNINGS = {
  standard: { label: 'Standard (E A D G B E)', strings: ['E', 'A', 'D', 'G', 'B', 'E'] as NoteName[] },
  dropD: { label: 'Drop D (D A D G B E)', strings: ['D', 'A', 'D', 'G', 'B', 'E'] as NoteName[] },
  dadgad: { label: 'DADGAD', strings: ['D', 'A', 'D', 'G', 'A', 'D'] as NoteName[] },
  openG: { label: 'Open G (D G D G B D)', strings: ['D', 'G', 'D', 'G', 'B', 'D'] as NoteName[] },
} as const;
export type TuningKey = keyof typeof TUNINGS;

const index = (note: NoteName) => NOTES.indexOf(note);

/** The note `semitones` above `note`, wrapping around the octave. */
export function transpose(note: NoteName, semitones: number): NoteName {
  return NOTES[(((index(note) + semitones) % 12) + 12) % 12];
}

export function scaleNotes(root: NoteName, scale: ScaleKey): NoteName[] {
  return SCALES[scale].steps.map((step) => transpose(root, step));
}

export interface FretCell {
  fret: number;
  note: NoteName;
  inScale: boolean;
  isRoot: boolean;
}

/**
 * The fretboard for a tuning: for each string (lowest first), the cells for
 * frets 0..frets, marking which notes belong to the scale and which is the root.
 */
export function fretboard(tuning: NoteName[], root: NoteName, scale: ScaleKey, frets = 12): FretCell[][] {
  const inScale = new Set(scaleNotes(root, scale));
  return tuning.map((open) =>
    Array.from({ length: frets + 1 }, (_, fret) => {
      const note = transpose(open, fret);
      return { fret, note, inScale: inScale.has(note), isRoot: note === root };
    }),
  );
}

/** Which scale degrees are shown (1, b3, 5...) for labelling, by semitone distance from the root. */
export function degreeLabel(root: NoteName, note: NoteName): string {
  const names = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
  return names[(index(note) - index(root) + 12) % 12];
}

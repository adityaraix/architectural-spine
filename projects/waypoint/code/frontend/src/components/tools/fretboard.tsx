'use client';

import { useMemo, useState } from 'react';
import { degreeLabel, fretboard, NOTES, SCALES, TUNINGS, type NoteName, type ScaleKey, type TuningKey } from '@/lib/tools/music';

const FRETS = 12;
const MARKED = new Set([3, 5, 7, 9, 12]);

const selectClass = 'rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg';

/** A scale laid out on the guitar neck. Shows where each note of the scale lives, with the root picked out. */
export function Fretboard() {
  const [root, setRoot] = useState<NoteName>('A');
  const [scale, setScale] = useState<ScaleKey>('minorPentatonic');
  const [tuning, setTuning] = useState<TuningKey>('standard');
  const [labels, setLabels] = useState<'notes' | 'degrees'>('notes');

  const board = useMemo(() => fretboard(TUNINGS[tuning].strings, root, scale, FRETS), [root, scale, tuning]);
  // Drawn with the highest string on top, the way a guitarist sees the neck.
  const rows = [...board].map((cells, i) => ({ cells, string: i })).reverse();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm font-medium text-fg">
          Key
          <select value={root} onChange={(e) => setRoot(e.target.value as NoteName)} className={`${selectClass} block`}>
            {NOTES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-fg">
          Scale
          <select value={scale} onChange={(e) => setScale(e.target.value as ScaleKey)} className={`${selectClass} block`}>
            {Object.entries(SCALES).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-fg">
          Tuning
          <select value={tuning} onChange={(e) => setTuning(e.target.value as TuningKey)} className={`${selectClass} block`}>
            {Object.entries(TUNINGS).map(([key, t]) => (
              <option key={key} value={key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-1" role="group" aria-label="Show">
          {(['notes', 'degrees'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={labels === mode}
              onClick={() => setLabels(mode)}
              className={`rounded-md px-3 py-2 text-sm ${labels === mode ? 'bg-accent text-accent-fg' : 'bg-muted text-muted-fg hover:text-fg'}`}
            >
              {mode === 'notes' ? 'Note names' : 'Degrees'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border p-2">
        <table className="min-w-[640px] border-collapse text-xs" aria-label={`${root} ${SCALES[scale].label} on the fretboard`}>
          <thead>
            <tr>
              <th className="w-8" />
              {Array.from({ length: FRETS + 1 }, (_, fret) => (
                <th key={fret} scope="col" className={`pb-1 font-normal ${MARKED.has(fret) ? 'text-fg' : 'text-muted-fg'}`}>
                  {fret}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ cells, string }) => (
              <tr key={string}>
                <th scope="row" className="pr-1 text-right font-normal text-muted-fg">
                  {TUNINGS[tuning].strings[string]}
                </th>
                {cells.map((cell) => (
                  <td key={cell.fret} className={`h-8 border-b border-border/60 text-center ${cell.fret === 0 ? 'border-r-2 border-r-fg' : 'border-r border-r-border'}`}>
                    {cell.inScale && (
                      <span
                        data-root={cell.isRoot || undefined}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-micro font-medium ${cell.isRoot ? 'bg-accent text-accent-fg' : 'border border-accent text-fg'}`}
                      >
                        {labels === 'notes' ? cell.note : degreeLabel(root, cell.note)}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-fg">Filled dot: the root. Outlined: the other notes of the scale. Frets 3, 5, 7, 9 and 12 are the usual landmarks.</p>
    </div>
  );
}

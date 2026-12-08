'use client';

import { useState } from 'react';
import { CHORD_LIBRARY, parseChordLine } from '@/lib/tools/chords';
import { Button } from '@/components/ui/button';
import { ChordDiagram } from './chord-diagram';

const SELECT_NONE = '';

/** Pick a common chord, or type your own fingering, and get a diagram and the text to paste into a note. */
export function ChordLookup() {
  const [picked, setPicked] = useState('Am');
  const [custom, setCustom] = useState('');
  const [copied, setCopied] = useState(false);

  const line = custom.trim() ? (custom.includes(':') ? custom : `Custom: ${custom}`) : picked;
  const chord = picked === SELECT_NONE && !custom.trim() ? null : parseChordLine(line);
  const snippet = chord ? `\`\`\`chord\n${chord.name}: ${chord.frets.map((f) => (f === null ? 'x' : f)).join(f2(chord.frets))}\n\`\`\`` : '';

  function f2(frets: Array<number | null>) {
    return frets.some((f) => (f ?? 0) > 9) ? '-' : '';
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm font-medium text-fg">
          Common chord
          <select
            value={picked}
            onChange={(e) => {
              setPicked(e.target.value);
              setCustom('');
              setCopied(false);
            }}
            className="block rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg"
          >
            {Object.keys(CHORD_LIBRARY).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium text-fg">
          Or type a fingering, lowest string first
          <input
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              setCopied(false);
            }}
            placeholder="e.g. x02210 or Bb: x-1-3-3-3-1"
            spellCheck={false}
            className="block w-64 rounded-md border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-fg"
          />
        </label>
      </div>

      {chord ? (
        <div className="flex flex-wrap items-center gap-6">
          <ChordDiagram name={chord.name} frets={chord.frets} />
          <div className="space-y-2">
            <p className="text-xs text-muted-fg">Paste this into a note to draw the chord there:</p>
            <pre className="rounded-md bg-muted p-2 text-xs text-fg">{snippet}</pre>
            <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-danger">That is not a fingering. Use six characters, lowest string first: a fret number, or x for a muted string.</p>
      )}
    </div>
  );
}

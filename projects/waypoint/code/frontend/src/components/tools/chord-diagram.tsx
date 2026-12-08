import { layoutChord, parseChordBlock, type Fingering } from '@/lib/tools/chords';

const STRINGS = 6;
const W = 110;
const H = 140;
const LEFT = 22;
const RIGHT = W - 14;
const TOP = 34;
const BOTTOM = H - 10;

/** A guitar chord shape as an SVG diagram. Colours come from the theme, so it works in light and dark. */
export function ChordDiagram({ name, frets }: { name: string; frets: Fingering }) {
  const layout = layoutChord(frets);
  const stringGap = (RIGHT - LEFT) / (STRINGS - 1);
  const rowGap = (BOTTOM - TOP) / layout.rows;
  const x = (string: number) => LEFT + string * stringGap;
  const rowCentre = (row: number) => TOP + (row - 0.5) * rowGap;

  const description = frets.map((f, i) => `string ${i + 1} ${f === null ? 'muted' : f === 0 ? 'open' : `fret ${f}`}`).join(', ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} chord: ${description}`} className="h-auto w-28 text-fg">
      <text x={W / 2} y={13} textAnchor="middle" className="fill-fg text-small font-semibold">
        {name}
      </text>

      {/* the neck: a thick nut at the top in open position, otherwise a thin line and the fret the window starts at */}
      <line x1={LEFT} x2={RIGHT} y1={TOP} y2={TOP} className="stroke-fg" strokeWidth={layout.baseFret === 1 ? 3 : 1} />
      {Array.from({ length: layout.rows }, (_, r) => (
        <line key={r} x1={LEFT} x2={RIGHT} y1={TOP + (r + 1) * rowGap} y2={TOP + (r + 1) * rowGap} className="stroke-border" strokeWidth={1} />
      ))}
      {Array.from({ length: STRINGS }, (_, s) => (
        <line key={s} x1={x(s)} x2={x(s)} y1={TOP} y2={BOTTOM} className="stroke-muted-fg" strokeWidth={1} />
      ))}
      {layout.baseFret > 1 && (
        <text x={LEFT - 6} y={rowCentre(1) + 3} textAnchor="end" className="fill-muted-fg text-micro">
          {layout.baseFret}fr
        </text>
      )}

      {/* open and muted markers above the nut */}
      {frets.map((_, s) =>
        layout.open[s] ? (
          <circle key={`o${s}`} cx={x(s)} cy={TOP - 8} r={3.2} className="fill-none stroke-fg" strokeWidth={1} />
        ) : layout.muted[s] ? (
          <text key={`m${s}`} x={x(s)} y={TOP - 5} textAnchor="middle" className="fill-muted-fg text-micro">
            ×
          </text>
        ) : null,
      )}

      {layout.barre && (
        <rect
          x={x(layout.barre.from) - 4}
          y={rowCentre(layout.barre.row) - 4.5}
          width={x(layout.barre.to) - x(layout.barre.from) + 8}
          height={9}
          rx={4.5}
          className="fill-accent"
        />
      )}
      {layout.dots.map((row, s) => (row === null ? null : <circle key={`d${s}`} cx={x(s)} cy={rowCentre(row)} r={4.5} className="fill-accent stroke-bg" strokeWidth={0.5} />))}
    </svg>
  );
}

/** The ```chord fence in a note: one diagram per line, in a row. Lines that are not chords are skipped, and say so. */
export function ChordBlock({ source }: { source: string }) {
  const chords = parseChordBlock(source);
  if (chords.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-fg">
        No chords found here. Write one per line, like <code>Am: x02210</code>, or just a name like <code>G</code>.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap gap-4 py-2">
      {chords.map((chord, i) => (
        <ChordDiagram key={`${chord.name}-${i}`} name={chord.name} frets={chord.frets} />
      ))}
    </div>
  );
}

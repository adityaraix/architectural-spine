'use client';

import { useState } from 'react';
import type { ActivityGrid, GridCell } from '@/lib/activity-grid';

const LEVEL_CLASS: Record<GridCell['level'], string> = {
  0: 'bg-muted',
  1: 'bg-fg/25',
  2: 'bg-fg/50',
  3: 'bg-fg/75',
  4: 'bg-fg',
};

const DAY_LETTERS = ['M', '', 'W', '', 'F', '', ''];

function describe(cell: GridCell): string {
  const when = new Date(`${cell.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  if (cell.sessions === 0) return `${when} · nothing logged`;
  return `${when} · ${cell.minutes} min · ${cell.sessions} ${cell.sessions === 1 ? 'session' : 'sessions'}`;
}

/** The activity grid: one square per day, darker for more time. Squares fade in left to right; hover or focus one to read it. */
export function ActivityGridView({ grid, todayKey }: { grid: ActivityGrid; todayKey: string }) {
  const [hover, setHover] = useState<GridCell | null>(null);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-2">
          <div className="flex flex-col justify-between pt-[18px] font-mono text-micro uppercase leading-none text-muted-fg" aria-hidden>
            {DAY_LETTERS.map((l, i) => (
              <span key={i} className="h-[13px]">
                {l}
              </span>
            ))}
          </div>
          <div>
            <div className="relative mb-1 h-4 font-mono text-micro uppercase text-muted-fg" aria-hidden>
              {grid.months.map((m) => (
                <span key={m.column} className="absolute" style={{ left: m.column * 16 }}>
                  {m.label}
                </span>
              ))}
            </div>
            <div className="flex gap-[3px]" role="img" aria-label={`Activity over the last ${grid.weeks.length} weeks: ${grid.activeDays} active ${grid.activeDays === 1 ? 'day' : 'days'}, ${grid.totalMinutes} minutes`}>
              {grid.weeks.map((week, w) => (
                <div key={w} className="flex flex-col gap-[3px]">
                  {week.map((cell) => (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={cell.future}
                      aria-label={describe(cell)}
                      onMouseEnter={() => setHover(cell)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(cell)}
                      onBlur={() => setHover(null)}
                      style={{ animationDelay: `${w * 14}ms` }}
                      className={`h-[13px] w-[13px] animate-pop-in rounded-[3px] transition-transform duration-150 hover:scale-125 focus-visible:scale-125 ${
                        cell.future ? 'opacity-0' : LEVEL_CLASS[cell.level]
                      } ${cell.date === todayKey ? 'ring-2 ring-signal ring-offset-1 ring-offset-bg' : ''}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 text-xs text-muted-fg">
        <span aria-live="polite" className="min-h-4 font-mono">
          {hover ? describe(hover) : `${grid.activeDays} active ${grid.activeDays === 1 ? 'day' : 'days'} · ${grid.totalMinutes} min in ${grid.weeks.length} weeks`}
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          less
          {([0, 1, 2, 3, 4] as const).map((l) => (
            <span key={l} className={`h-[10px] w-[10px] rounded-[2px] ${LEVEL_CLASS[l]}`} />
          ))}
          more
        </span>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { InspectedCandidate, Intent, TodayInspection } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const TERM_LABELS: Record<string, string> = {
  project: 'Active project',
  momentum: 'Recent momentum',
  review: 'Due for review',
  struggle: 'Felt hard last time',
  novelty: 'Not started yet',
  goal: 'Supports an active goal',
  resource: 'You saved something for it',
  focus: 'You said you are focusing on it',
  priority: 'You said it is a priority',
  curious: 'You said you were curious',
  bridge: 'Connects what you do',
  dormant: 'Left alone a while',
  applied: 'Not yet used in a creation',
  fatigue: 'Recently skipped',
  repetition: 'Shown recently',
  preference: 'How you like to learn',
  relevance: 'You said it is not relevant',
  difficulty: 'Too hard / too easy for you',
  gap: 'Learned but not yet practised or applied',
  jitter: 'Daily tie-breaker',
};

const REASONS: Record<string, string> = {
  too_long: 'Too long for your time budget',
  lower_score: 'Outscored, or its type was already taken',
};

function CandidateRow({ candidate }: { candidate: InspectedCandidate }) {
  const [open, setOpen] = useState(false);
  const max = Math.max(...candidate.breakdown.map((row) => Math.abs(row.contribution)), 0.01);

  return (
    <li className="border-t border-border py-2 first:border-t-0">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 text-left" aria-expanded={open}>
        <span className="w-6 text-xs text-muted-fg">{candidate.selected ? `#${candidate.rank}` : '–'}</span>
        <span className={`flex-1 text-sm ${candidate.selected ? 'font-medium text-fg' : 'text-muted-fg'}`}>{candidate.title}</span>
        <Badge>{candidate.type}</Badge>
        <span className="w-12 text-right text-xs tabular-nums text-muted-fg">{candidate.score.toFixed(2)}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-1 pl-8">
          {!candidate.selected && candidate.rejectedBecause && (
            <p className="text-xs text-warning">{REASONS[candidate.rejectedBecause]}</p>
          )}
          {candidate.breakdown.map((row) => (
            <div key={row.term} className="flex items-center gap-2 text-xs">
              <span className="w-44 text-muted-fg">{TERM_LABELS[row.term] ?? row.term}</span>
              <span className="h-1.5 flex-1 rounded bg-muted">
                <span
                  className={`block h-1.5 rounded ${row.contribution < 0 ? 'bg-danger' : 'bg-accent'}`}
                  style={{ width: `${(Math.abs(row.contribution) / max) * 100}%` }}
                />
              </span>
              <span className="w-14 text-right tabular-nums text-fg">
                {row.contribution >= 0 ? '+' : ''}
                {row.contribution.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

/** Every candidate the engine considered today and how each term scored it -- for tuning, not for everyday use. */
export function EngineInspector({ spaceId, intent, refreshKey }: { spaceId: string; intent: Intent; refreshKey: unknown }) {
  const [data, setData] = useState<TodayInspection | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    api
      .get<TodayInspection>(`/today/inspect?spaceId=${spaceId}&intent=${intent}`)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [spaceId, intent, refreshKey]);

  return (
    <Card className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h2 className="eyebrow">Why these suggestions</h2>
        {data?.run && (
          <span className="text-xs text-muted-fg">
            v{data.run.engineVersion} · {data.run.minutes} min · {data.candidates.length} candidates
          </span>
        )}
      </div>
      {failed ? (
        <p className="text-sm text-muted-fg">Could not load the reasons.</p>
      ) : !data ? (
        <Skeleton className="h-24 w-full" />
      ) : !data.run ? (
        <p className="text-sm text-muted-fg">No run for this intent today yet.</p>
      ) : data.candidates.length === 0 ? (
        <p className="text-sm text-muted-fg">Nothing came up to suggest.</p>
      ) : (
        <ul>
          {data.candidates.map((candidate) => (
            <CandidateRow key={candidate.key} candidate={candidate} />
          ))}
        </ul>
      )}
    </Card>
  );
}

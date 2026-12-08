'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { elapsedMs, formatElapsed, initialTimer, isRunning, minutesToLog, pause, reset, start, type TimerState } from '@/lib/tools/timer';
import type { Space } from '@/types/api';
import { Button } from '@/components/ui/button';
import { SessionLogForm, type SessionPrefill } from '@/components/common/session-log-form';

const KEY = 'learnstuff:practice-timer';

function load(): TimerState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return initialTimer;
    const parsed = JSON.parse(raw) as TimerState;
    return typeof parsed.accumulatedMs === 'number' && (parsed.startedAt === null || typeof parsed.startedAt === 'number') ? parsed : initialTimer;
  } catch {
    return initialTimer;
  }
}

/**
 * A stopwatch for practice. It remembers its start time, so a closed tab or a
 * sleeping laptop does not lose the session, and finishing it logs the time as
 * a real session (the same kind Today logs).
 */
export function PracticeTimer({ space }: { space: Space }) {
  const [state, setState] = useState<TimerState>(initialTimer);
  const [now, setNow] = useState(() => Date.now());
  const [loaded, setLoaded] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [prefill, setPrefill] = useState<SessionPrefill | undefined>(undefined);
  const [presetTopics, setPresetTopics] = useState<string[]>([]);
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    setState(load());
    setLoaded(true);
    // `?concept=<id>` preselects the topic when finishing (a link from a topic page).
    const concept = new URLSearchParams(window.location.search).get('concept');
    if (concept) setPresetTopics([concept]);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Not saved, still works for this page view.
    }
  }, [state, loaded]);

  useEffect(() => {
    if (!isRunning(state)) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state]);

  const elapsed = elapsedMs(state, now);

  function finish() {
    const paused = pause(state, Date.now());
    setState(paused);
    setPrefill({ kind: 'practice', minutes: Math.min(600, minutesToLog(elapsedMs(paused, Date.now())) || 1) });
    setFinishing(true);
    setLogged(false);
  }

  function onLogged() {
    setLogged(true);
    setFinishing(false);
    setState(reset());
  }

  return (
    <div className="space-y-4">
      <p className="text-5xl font-semibold tabular-nums text-fg" role="timer" aria-label="Elapsed practice time">
        {formatElapsed(elapsed)}
      </p>

      {!finishing && (
        <div className="flex flex-wrap gap-2">
          {isRunning(state) ? (
            <Button variant="secondary" onClick={() => setState(pause(state, Date.now()))}>
              Pause
            </Button>
          ) : (
            <Button onClick={() => setState(start(state, Date.now()))}>{state.accumulatedMs > 0 ? 'Resume' : 'Start'}</Button>
          )}
          <Button variant="secondary" onClick={finish} disabled={elapsed < 1000}>
            Finish and log
          </Button>
          <Button variant="ghost" onClick={() => setState(reset())} disabled={elapsed === 0 && !isRunning(state)}>
            Reset
          </Button>
        </div>
      )}

      {finishing && (
        <div className="space-y-3">
          <SessionLogForm
            spaceId={space.id}
            title="Log this as a practice session"
            conceptIds={presetTopics}
            pickTopics
            sessionFields={space.settings.sessionFields ?? []}
            prefill={prefill}
            onLogged={onLogged}
          />
          <Button variant="ghost" onClick={() => setFinishing(false)} className="min-h-[44px]">
            Keep timing
          </Button>
        </div>
      )}

      {logged && (
        <p className="text-sm text-success" role="status">
          Session logged.{' '}
          <Link href="/history" className="underline">
            See it in History
          </Link>
        </p>
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { beatsBefore, clampBpm, MAX_BPM, MIN_BPM, tapTempo, type BeatCursor } from '@/lib/tools/metronome';
import { Button } from '@/components/ui/button';

const LOOKAHEAD_MS = 25; // how often the scheduler wakes
const SCHEDULE_AHEAD_S = 0.12; // how far ahead it schedules

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

/**
 * A metronome driven by the audio clock, not by setInterval, so it does not
 * drift or stutter when the page is busy. A timer wakes often and schedules
 * every click due in the next fraction of a second. Tempo and bar length
 * can be changed while it plays.
 */
export function Metronome() {
  const [bpm, setBpm] = useState(100);
  const [beatsPerBar, setBeatsPerBar] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const cursor = useRef<BeatCursor>({ nextTime: 0, nextIndex: 0 });
  const bpmRef = useRef(bpm);
  const barRef = useRef(beatsPerBar);
  const taps = useRef<number[]>([]);
  const visualTimers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);
  useEffect(() => {
    barRef.current = beatsPerBar;
  }, [beatsPerBar]);

  const click = useCallback((ctx: AudioContext, time: number, accent: boolean) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = accent ? 1000 : 700;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.6 : 0.35, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }, []);

  const tick = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    const { beats, cursor: next } = beatsBefore(cursor.current, ctx.currentTime + SCHEDULE_AHEAD_S, bpmRef.current, barRef.current);
    cursor.current = next;
    for (const beat of beats) {
      click(ctx, beat.time, beat.accent);
      // the dot lights up when the click sounds, not when it was scheduled
      visualTimers.current.push(setTimeout(() => setActiveBeat(beat.index), Math.max(0, (beat.time - ctx.currentTime) * 1000)));
    }
  }, [click]);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    visualTimers.current.forEach(clearTimeout);
    visualTimers.current = [];
    setPlaying(false);
    setActiveBeat(null);
  }, []);

  const start = useCallback(async () => {
    const Ctx = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Ctx) {
      setUnsupported(true);
      return;
    }
    // Created on the first press: browsers only allow audio after a user gesture.
    audio.current ??= new Ctx();
    await audio.current.resume();
    cursor.current = { nextTime: audio.current.currentTime + 0.05, nextIndex: 0 };
    tick();
    timer.current = setInterval(tick, LOOKAHEAD_MS);
    setPlaying(true);
  }, [tick]);

  // Leave nothing running when the page is left.
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      visualTimers.current.forEach(clearTimeout);
      void audio.current?.close();
    },
    [],
  );

  function tap() {
    taps.current = [...taps.current.slice(-8), Date.now()];
    const tempo = tapTempo(taps.current);
    if (tempo) setBpm(tempo);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => setBpm((b) => clampBpm(b - 1))} aria-label="Slower by one">
          −
        </Button>
        <label className="flex items-baseline gap-2 text-sm font-medium text-fg">
          <input
            type="number"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => setBpm(clampBpm(Number(e.target.value)))}
            aria-label="Beats per minute"
            className="w-20 rounded-md border border-border bg-surface px-2 py-2 text-center text-2xl font-semibold text-fg"
          />
          BPM
        </label>
        <Button variant="secondary" onClick={() => setBpm((b) => clampBpm(b + 1))} aria-label="Faster by one">
          +
        </Button>
        <Button variant="ghost" onClick={tap}>
          Tap tempo
        </Button>
      </div>

      <input type="range" min={MIN_BPM} max={MAX_BPM} value={bpm} onChange={(e) => setBpm(clampBpm(Number(e.target.value)))} aria-label="Tempo" className="w-full accent-accent" />

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-fg">
          Beats per bar
          <select value={beatsPerBar} onChange={(e) => setBeatsPerBar(Number(e.target.value))} className="rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-fg">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2" aria-hidden="true" data-testid="beats">
          {Array.from({ length: beatsPerBar }, (_, i) => (
            <span key={i} data-active={activeBeat === i ? 'true' : 'false'} className={`h-4 w-4 rounded-full border border-border ${activeBeat === i ? (i === 0 ? 'bg-accent' : 'bg-fg') : 'bg-muted'}`} />
          ))}
        </div>
      </div>

      <Button onClick={playing ? stop : start} className="w-32">
        {playing ? 'Stop' : 'Start'}
      </Button>
      {unsupported && <p className="text-sm text-danger">This browser cannot play audio from a web page, so the metronome is not available here.</p>}
    </div>
  );
}

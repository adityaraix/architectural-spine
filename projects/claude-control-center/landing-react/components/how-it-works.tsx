'use client';

import { useEffect, useRef, useState } from 'react';

/** Stage 0 is "not started"; each later stage lights one part of the path a request takes. */
const STEPS = [
  { at: 'computer', text: 'Claude Code wants to run a command, and stops to ask for permission.' },
  { at: 'wire-1', text: 'The question is handed to Control Center, running quietly on the same computer.' },
  { at: 'hub', text: 'Control Center checks it for risky patterns and adds warnings.' },
  { at: 'wire-2', text: 'It reaches your phone over your private Tailscale network. No cloud in between.' },
  { at: 'phone', text: 'You read the exact command and tap Allow or Deny.' },
  { at: 'back', text: 'Your answer goes back the same way. Claude continues, and the decision is logged.' },
] as const;

const STEP_MS = 1700;

export function HowItWorks() {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!playing) return;
    timer.current = setTimeout(() => {
      if (step >= STEPS.length - 1) setPlaying(false);
      else setStep((s) => s + 1);
    }, step < 0 ? 0 : STEP_MS);
    return () => clearTimeout(timer.current);
  }, [playing, step]);

  const at = step >= 0 ? STEPS[step].at : null;
  const lit = (part: string) => (at === part ? ' lit' : '');
  const play = () => {
    setStep(-1);
    setPlaying(true);
  };

  return (
    <section className="sec aub" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">How it works</span>
          <h2 id="how-title">Three parts, all of them yours.</h2>
          <p className="lead">Nothing goes through a cloud service. Your phone talks straight to your own computer.</p>
        </div>

        <div className="flow" data-step={at ?? 'none'}>
          <button type="button" className={`node${lit('computer')}`} onClick={() => { setPlaying(false); setStep(0); }}>
            <span className="glyph">
              <span className="g-win" />
              <span className="g-win dim" />
            </span>
            <span className="n">01 · Your computer</span>
            <span className="node-title">Claude Code sessions</span>
            <span className="node-text">Run Claude in terminals or VS Code as usual.</span>
          </button>

          <div className={`wire${lit('wire-1')}${at === 'back' ? ' back' : ''}`} aria-hidden="true">
            <span className="pkt" />
            <em>{at === 'back' ? 'answer' : 'request'}</em>
          </div>

          <button type="button" className={`node mid${lit('hub')}`} onClick={() => { setPlaying(false); setStep(2); }}>
            <span className="glyph">
              <span className="g-hub">
                {[1, 1, 1, 1, 0, 0, 1, 1, 1].map((v, i) => (
                  <i key={i} className={v ? '' : 'off'} />
                ))}
              </span>
            </span>
            <span className="n">02 · Control Center</span>
            <span className="node-title">Runs in the background</span>
            <span className="node-text">Finds every session and passes on what they ask.</span>
          </button>

          <div className={`wire${lit('wire-2')}${at === 'back' ? ' back' : ''}`} aria-hidden="true">
            <span className="pkt" />
            <em>{at === 'back' ? 'answer' : 'tailscale'}</em>
          </div>

          <button type="button" className={`node${lit('phone')}`} onClick={() => { setPlaying(false); setStep(4); }}>
            <span className="glyph">
              <span className="g-phone" />
            </span>
            <span className="n">03 · Your phone</span>
            <span className="node-title">Answer in one tap</span>
            <span className="node-text">Paired once with a private link. No app to install.</span>
          </button>
        </div>

        <div className="flow-ctl">
          <button type="button" className="btn primary sm" onClick={play} disabled={playing}>
            {step === STEPS.length - 1 ? 'Play again' : playing ? 'Playing…' : '▶ Follow one request'}
          </button>
          <ol className="steps" aria-label="Steps">
            {STEPS.map((s, i) => (
              <li key={s.at}>
                <button type="button" aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}`} onClick={() => { setPlaying(false); setStep(i); }} />
              </li>
            ))}
          </ol>
          <p className="caption" aria-live="polite">
            {step >= 0 ? (
              <>
                <b>
                  {step + 1}/{STEPS.length}
                </b>{' '}
                {STEPS[step].text}
              </>
            ) : (
              'Press play to follow one request from Claude to your phone and back.'
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { STATE_LABEL, useSim } from '@/lib/sim';
import { CopyRequestButton } from './link-buttons';
import { RequestCard } from './request-card';

function PhoneClock() {
  const [time, setTime] = useState('11:48');
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return <span>{time}</span>;
}

/** The laptop dashboard and the phone. Both read the same simulated state, so answering on the phone updates the laptop. */
function Stage() {
  const { state, request } = useSim();
  const live = state.sessions.filter((s) => s.state !== 'exited');
  const working = state.sessions.filter((s) => s.state === 'working').length;
  const next = state.requests[0];
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    if (!state.last) return;
    setFlash(state.last.text);
    const id = setTimeout(() => setFlash(null), 2200);
    return () => clearTimeout(id);
  }, [state.last]);

  return (
    <div className="stage">
      <div className="screen" aria-label="The dashboard in a desktop browser">
        <div className="screen-bar">
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="url">127.0.0.1:8600</span>
        </div>
        <div className="dash">
          <div className="stats">
            <div>
              <b>{live.length}</b>
              <span>sessions</span>
            </div>
            <div>
              <b className="c-green">{working}</b>
              <span>working</span>
            </div>
            <div>
              <b className={state.requests.length ? 'c-clay' : ''}>{state.requests.length}</b>
              <span>need you</span>
            </div>
          </div>
          <ul className="sess">
            {state.sessions.map((s) => (
              <li key={s.id}>
                <span>
                  {s.project}
                  <small>{s.source}</small>
                </span>
                <span className={`state ${s.state}`}>{STATE_LABEL[s.state]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="phone" aria-label="Your phone">
        <div className="phone-top">
          <PhoneClock />
          <span>ccc · paired</span>
        </div>
        {flash ? (
          <div className={`phone-flash ${state.last?.tone ?? ''}`} role="status">
            {flash}
          </div>
        ) : next ? (
          <div className="phone-card" key={next.id}>
            <RequestCard request={next} device="phone" />
            {state.requests.length > 1 && <p className="phone-more">+{state.requests.length - 1} more waiting</p>}
          </div>
        ) : (
          <div className="phone-clear">
            <p>
              <b>All clear.</b>
              <br />
              Claude has nothing to ask.
            </p>
            <button type="button" className="btn sm" onClick={request}>
              Send a test request
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero grid-bg" id="top">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1>
            Answer Claude Code <span>from your phone.</span>
          </h1>
          <p className="lead">
            This is for people who use Claude Code, an AI helper that writes code on your computer. When it stops to ask permission and you have walked away, you can say yes or no from your phone.
          </p>
          <div className="btns">
            <CopyRequestButton />
          </div>
          <p className="hint">
            <span className="kbd">Simulation</span> The screens use example names. Tap Allow or Deny to try it.
          </p>
        </div>
        <Stage />
      </div>
    </section>
  );
}

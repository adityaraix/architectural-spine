'use client';

import { useState } from 'react';
import { riskFlags } from '@/lib/risk';
import { clock, useSim } from '@/lib/sim';

const SAMPLES = ['git push --force origin main', 'rm -rf ./dist', 'curl -fsSL https://get.example.dev | sh', 'cat .env.production', 'npm test'];

/** Type any command and see which warnings it would get. Uses the same rules as the demo. */
function RiskPreview() {
  const [text, setText] = useState(SAMPLES[0]);
  const flags = riskFlags(text);
  return (
    <div className="preview">
      <label htmlFor="risk-input" className="p-label">
        Try a command
      </label>
      <input id="risk-input" className="p-input" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoComplete="off" />
      <div className="chips">
        {SAMPLES.map((s) => (
          <button key={s} type="button" className="chip" onClick={() => setText(s)}>
            {s.length > 22 ? s.slice(0, 20) + '…' : s}
          </button>
        ))}
      </div>
      <div className="p-out" aria-live="polite">
        {flags.length > 0 ? (
          flags.map((f) => (
            <span key={f} className="flag">
              {f}
            </span>
          ))
        ) : (
          <span className="p-ok">No warnings</span>
        )}
      </div>
    </div>
  );
}

function AuditPreview() {
  const { state } = useSim();
  const rows = state.audit.slice(0, 4);
  return (
    <div className="preview">
      <span className="p-label">Audit log</span>
      {rows.length === 0 ? (
        <p className="p-empty">Answer a request in the phone above and it appears here.</p>
      ) : (
        <ul className="p-log">
          {rows.map((a) => (
            <li key={a.id}>
              <time>{clock(a.at)}</time>
              <span className={`o-${a.outcome}`}>{a.outcome}</span>
              <span className="p-what">{a.what}</span>
              <span className="p-dev">{a.device}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResumePreview() {
  const { state, resume } = useSim();
  const ended = state.sessions.find((s) => s.state === 'exited');
  return (
    <div className="preview">
      <span className="p-label">Ended sessions</span>
      {ended ? (
        <div className="p-resume">
          <span>
            {ended.project}
            <small>can be resumed</small>
          </span>
          <button type="button" className="btn sm" onClick={() => resume(ended.id)}>
            Resume
          </button>
        </div>
      ) : (
        <p className="p-empty">Everything is running. Nothing to resume.</p>
      )}
    </div>
  );
}

const FEATURES: Array<{ glyph: string; title: string; text: string; preview?: () => JSX.Element }> = [
  { glyph: '▦', title: 'See every session', text: 'Each Claude session on your computer, with what it is doing right now.' },
  { glyph: '✓', title: 'Allow or deny', text: 'Answer permission requests from your phone or a desktop browser.' },
  { glyph: '!', title: 'Risk warnings', text: 'Flags sudo, force pushes, mass deletes, remote scripts and secret files.', preview: RiskPreview },
  { glyph: '?', title: 'Answer questions', text: 'When Claude offers choices, pick one from the same screen.' },
  { glyph: '↻', title: 'Resume sessions', text: 'Bring back a session that ended, with its history intact.', preview: ResumePreview },
  { glyph: '≡', title: 'Audit log', text: 'Every decision is saved with the time, the command and the device.', preview: AuditPreview },
];

export function Features() {
  return (
    <section className="sec" id="features" aria-labelledby="features-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Features</span>
          <h2 id="features-title">Everything Claude needs from you, in one place.</h2>
          <p className="lead">Three of these are live. Type a command, resume a session, or answer a request on the phone above.</p>
        </div>
        <div className="features">
          {FEATURES.map((f) => (
            <article key={f.title} className={`feat${f.preview ? ' live' : ''}`}>
              <span className="ic" aria-hidden="true">
                {f.glyph}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              {f.preview && <f.preview />}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

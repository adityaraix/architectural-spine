'use client';

import { clock, STATE_LABEL, useSim } from '@/lib/sim';
import { RequestCard } from './request-card';

/** A full, working copy of the dashboard. Everything on it is simulated in the browser. */
export function Demo() {
  const { state, request, resume, setAuto, reset } = useSim();
  const { sessions, requests, audit, auto, last } = state;

  return (
    <section className="sec aub" id="demo" aria-labelledby="demo-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Try it</span>
          <h2 id="demo-title">This is what you see.</h2>
          <p className="lead">A working copy of the dashboard. Nothing real runs, but every button does what it would do.</p>
        </div>

        <div className="app">
          <div className="app-bar">
            <span className="url">127.0.0.1:8600</span>
            <div className="app-tools">
              <button type="button" className="btn sm" onClick={request} disabled={requests.length >= 3}>
                + Simulate a request
              </button>
              <label className="toggle">
                <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
                <span className="box" aria-hidden="true" />
                Keep them coming
              </label>
              <button type="button" className="btn sm" onClick={reset}>
                Reset
              </button>
            </div>
          </div>

          <div className="app-body">
            <div className="col">
              <h3 className="col-h">
                Needs you <span className={`count${requests.length ? ' on' : ''}`}>{requests.length}</span>
              </h3>
              {requests.length === 0 ? (
                <div className="empty">
                  <b>Nothing waiting.</b>
                  <span>Press “Simulate a request” to see what a pause from Claude looks like.</span>
                </div>
              ) : (
                <div className="req-list">
                  {requests.map((r) => (
                    <RequestCard key={r.id} request={r} device="browser" />
                  ))}
                </div>
              )}
              {last && (
                <p className={`last ${last.tone}`} role="status" key={last.at}>
                  {last.text}
                </p>
              )}
            </div>

            <div className="col">
              <h3 className="col-h">
                Sessions <span className="count">{sessions.length}</span>
              </h3>
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">Project</th>
                    <th scope="col" className="hs">
                      Opened in
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s.id}>
                      <td>{s.project}</td>
                      <td className="m hs">{s.source}</td>
                      <td>
                        <span className={`state ${s.state}`}>{STATE_LABEL[s.state]}</span>
                      </td>
                      <td className="act">
                        {s.state === 'exited' && (
                          <button type="button" className="link" onClick={() => resume(s.id)}>
                            Resume
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h3 className="col-h" style={{ marginTop: 28 }}>
                Audit log <span className="count">{audit.length}</span>
              </h3>
              {audit.length === 0 ? (
                <p className="p-empty">Decisions you make are written here.</p>
              ) : (
                <ul className="p-log">
                  {audit.slice(0, 6).map((a) => (
                    <li key={a.id}>
                      <time>{clock(a.at)}</time>
                      <span className={`o-${a.outcome}`}>{a.outcome}</span>
                      <span className="p-what">
                        {a.project} · {a.what}
                      </span>
                      <span className="p-dev">{a.device}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';

/** Without / with, side by side. The toggle swaps which side is lit, so the difference is felt, not just read. */
export function Problem() {
  const [withIt, setWithIt] = useState(false);
  return (
    <section className="sec" aria-labelledby="problem-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">The problem</span>
          <h2 id="problem-title">Claude stops and waits. Often while you are away.</h2>
        </div>

        <div className="switch" role="group" aria-label="Compare">
          <button type="button" aria-pressed={!withIt} onClick={() => setWithIt(false)}>
            Without it
          </button>
          <button type="button" aria-pressed={withIt} onClick={() => setWithIt(true)}>
            With Claude Control Center
          </button>
        </div>

        <div className="versus" data-with={withIt ? 'true' : 'false'}>
          <div className="side without">
            <span className="tag">Without it</span>
            <h3>Work stalls at a prompt nobody sees.</h3>
            <p>Before Claude runs something risky, it asks first. That is good. But if you have stepped away, the session just sits there until you come back.</p>
            <div className="mini-term" aria-label="A terminal waiting for an answer">
              <div>
                <span className="t-user">you@ubuntu</span>:<span className="t-path">~/infra</span>$ claude
              </div>
              <div className="t-dim">… reading files, writing the release script</div>
              <div>
                <span className="t-warn">?</span> Allow Bash: git push --force origin main <span className="t-dim">(y/n)</span> <span className="cursor" />
              </div>
              <div className="t-dim stall">⏸ waiting 47 minutes</div>
            </div>
          </div>
          <div className="side with">
            <span className="tag">With Claude Control Center</span>
            <h3>The question comes to you.</h3>
            <p>The same request appears on your phone with the exact command and a warning for anything risky. Tap Allow or Deny, and Claude carries on.</p>
            <ol className="timeline">
              <li>
                <time>11:48:02</time> Claude asks to force-push
              </li>
              <li>
                <time>11:48:03</time> Your phone shows the request
              </li>
              <li>
                <time>11:48:11</time> You tap <b className="c-green">Allow</b>
              </li>
              <li>
                <time>11:48:11</time> Claude continues
              </li>
            </ol>
            <p className="small">No answer in time? Nothing happens. Claude asks in the terminal as it normally would.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

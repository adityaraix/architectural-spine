'use client';

import { useState } from 'react';
import { TARBALL } from '@/lib/links';
import { useToast } from './toast';

// Step 3 matters: without --hooks the dashboard never hears from Claude Code.
const COMMANDS = ['npm install', 'npm pack', `npm install -g ./${TARBALL}`, 'ccc install --hooks'];

export function Install() {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(COMMANDS.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast('Copy was blocked. Select the commands and copy them.');
    }
  }

  return (
    <section className="sec aub" id="details" aria-labelledby="details-title">
      <div className="wrap install">
        <div>
          <span className="eyebrow">Technical details</span>
          <h2 id="details-title" style={{ marginTop: 14 }}>
            Setting it up.
          </h2>
          <p className="lead">
            Once you have the code, run these in its <code>code</code> folder. The last one also registers the “hooks”: small scripts Claude Code runs to tell Control Center what it needs. Your Claude settings file is backed up first.
          </p>
          <p className="lead">Built with Node.js and TypeScript. The dashboard is plain web pages that update live.</p>
        </div>
        <div>
          <div className="term">
            <div className="term-body">
              {COMMANDS.map((c) => (
                <div className="term-line" key={c}>
                  <span className="t-dim">$</span> <span className="term-cmd">{c}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="install-actions">
            <button type="button" className="btn sm" onClick={copyAll}>
              {copied ? 'Copied' : 'Copy commands'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

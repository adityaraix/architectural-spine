'use client';

import { useState } from 'react';
import { TARBALL } from '@/lib/links';
import { DownloadButton, GitHubButton } from './link-buttons';
import { useToast } from './toast';

const COMMANDS = [`npm install -g ./${TARBALL}`, 'ccc install'];

const HELP = [
  { cmd: 'ccc pair', text: 'show the phone link' },
  { cmd: 'ccc status', text: 'is it running' },
  { cmd: 'ccc doctor', text: 'check the setup' },
  { cmd: 'ccc uninstall', text: 'remove it' },
];

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Install() {
  const toast = useToast();
  const [copied, setCopied] = useState<number | 'all' | null>(null);

  async function onCopy(which: number | 'all') {
    const text = which === 'all' ? COMMANDS.join('\n') : COMMANDS[which];
    const ok = await copy(text);
    if (!ok) {
      toast('Copy was blocked. Select the command and copy it.');
      return;
    }
    setCopied(which);
    setTimeout(() => setCopied(null), 1600);
  }

  return (
    <section className="sec aub" id="install" aria-labelledby="install-title">
      <div className="wrap install">
        <div>
          <span className="eyebrow">Install</span>
          <h2 id="install-title" style={{ marginTop: 14 }}>
            Set up in two commands.
          </h2>
          <p className="lead">It installs as a background service that starts when you log in. Then open the pairing link on your phone once.</p>
          <div className="btns" style={{ marginTop: 28 }}>
            <DownloadButton hideIfMissing />
            <GitHubButton label="GitHub" />
          </div>
        </div>

        <div>
          <div className="term">
            <div className="term-bar">
              <span>Terminal</span>
              <b>you@ubuntu: ~</b>
              <span className="term-ctl" aria-hidden="true">
                <span>–</span>
                <span>□</span>
                <span>×</span>
              </span>
            </div>
            <div className="term-body">
              {COMMANDS.map((c, i) => (
                <div className="term-line" key={c}>
                  <span className="t-user">you@ubuntu</span>:<span className="t-path">~</span>$ <span className="term-cmd">{c}</span>
                  <button type="button" className="term-copy" onClick={() => onCopy(i)} aria-label={`Copy: ${c}`}>
                    {copied === i ? 'copied' : 'copy'}
                  </button>
                </div>
              ))}
              <div className="t-ok">✓ service started on :8600</div>
              <div className="t-dim">  open this on your phone to pair:</div>
              <div className="t-dim">  http://100.x.y.z:8600/pair#••••••••</div>
              <div>
                <span className="t-user">you@ubuntu</span>:<span className="t-path">~</span>$ <span className="cursor" />
              </div>
            </div>
          </div>
          <div className="install-actions">
            <button type="button" className="btn sm" onClick={() => onCopy('all')}>
              {copied === 'all' ? 'Copied' : 'Copy both commands'}
            </button>
            <span className="t-dim">Needs Linux and Node.js 20 or newer.</span>
          </div>
          <dl className="cmdlist">
            {HELP.map((h) => (
              <div key={h.cmd}>
                <dt>{h.cmd}</dt>
                <dd>{h.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

const QUESTIONS = [
  { q: 'Do I need an app on my phone?', a: 'No. Your phone opens a web page. To reach your computer it uses Tailscale, a private network between your own devices. You pair the phone once with a private link.' },
  { q: 'Will my phone buzz when the page is closed?', a: 'No. There are no push notifications, so keep the page open.' },
  { q: 'Can it approve things without me?', a: 'No. If you do not answer a request from your terminal within about a minute, Claude Code asks in the terminal as usual. For tasks started from the dashboard, no answer counts as "no".' },
  { q: 'What can it see?', a: 'The commands and file names Claude asks about, and for tasks started from the dashboard, Claude’s replies. Claude Code itself still sends your work to Anthropic as it always does.' },
  { q: 'Which computers does it run on?', a: 'Linux with Node.js 20 or newer. It runs in the background as a systemd user service (a small program that starts when you log in).' },
];

export function Faq() {
  return (
    <section className="sec aub" id="questions" aria-labelledby="questions-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Questions</span>
          <h2 id="questions-title">Good to know.</h2>
        </div>
        <div className="faq">
          {QUESTIONS.map((x) => (
            <details key={x.q}>
              <summary>{x.q}</summary>
              <p>{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

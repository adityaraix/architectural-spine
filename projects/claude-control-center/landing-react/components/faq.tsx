const QUESTIONS = [
  { q: 'What is Claude Code?', a: "Claude Code is Anthropic's coding assistant that works in your terminal and editor. It can read code, run commands and make changes, and it asks before doing anything that needs permission." },
  { q: 'Do I need to install an app on my phone?', a: 'No. Your phone opens the dashboard in its browser. You pair it once with a private link, and it stays signed in.' },
  { q: 'What is Tailscale, and do I need it?', a: 'Tailscale is a free private network between your own devices. You need it only to reach the dashboard from your phone. On the same computer, just open 127.0.0.1:8600.' },
  { q: 'Which systems does it run on?', a: 'Linux with Node.js 20 or newer. It uses systemd user services to run in the background.' },
  { q: 'Can it approve things without me?', a: "No. It never approves on its own. If you don't answer, the request expires and Claude asks in the terminal." },
  { q: 'Can it read my code or chats?', a: 'No. It reads which Claude processes are running and the folder they were started in. Conversation text is stripped before anything leaves a hook.' },
];

export function Faq() {
  return (
    <section className="sec" id="faq" aria-labelledby="faq-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Questions</span>
          <h2 id="faq-title">Good to know.</h2>
        </div>
        <div className="faq">
          {QUESTIONS.map((x, i) => (
            <details key={x.q} open={i === 0}>
              <summary>{x.q}</summary>
              <p>{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

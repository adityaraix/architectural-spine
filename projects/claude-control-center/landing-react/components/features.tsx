const BENEFITS = [
  { glyph: '▦', title: 'See your sessions in one list', text: 'Each Claude Code window on your computer, and whether it is busy, waiting or finished.' },
  { glyph: '✓', title: 'Keep work moving', text: 'Allow or deny a request from your phone or a desktop browser.' },
  { glyph: '!', title: 'Notice risky commands', text: 'A warning appears for things like deleting many files or overwriting shared code. It is a hint, not a guard.' },
  { glyph: '?', title: 'Answer questions', text: 'When Claude offers choices, pick one, or type your own answer.' },
  { glyph: '+', title: 'Start a new task', text: 'Give Claude a folder and an instruction from the dashboard.' },
  { glyph: '≡', title: 'Look back', text: 'Your decisions are saved with the time and the network address of the device.' },
];

export function Features() {
  return (
    <section className="sec" id="benefits" aria-labelledby="benefits-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">What you get</span>
          <h2 id="benefits-title">Less waiting at your desk.</h2>
        </div>
        <div className="features">
          {BENEFITS.map((f) => (
            <article key={f.title} className="feat">
              <span className="ic" aria-hidden="true">
                {f.glyph}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

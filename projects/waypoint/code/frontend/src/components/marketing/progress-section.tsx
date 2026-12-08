import { Reveal } from './reveal';
import { CONTAINER, IllustrativeTag, SectionHeading } from './shared';

// Deterministic, made-up pattern. It is decoration, not data.
const LEVELS = ['bg-muted', 'bg-fg/20', 'bg-fg/40', 'bg-fg/65', 'bg-fg'];
const WEEKS = 16;
function level(week: number, day: number) {
  const v = (week * 5 + day * 3 + ((week * day) % 4)) % 7;
  if (week < 3 && v < 4) return 0;
  return v < 2 ? 0 : v < 3 ? 1 : v < 5 ? 2 : v < 6 ? 3 : 4;
}

const DAYS = [
  { d: 'Mon', w: 'w-3/5' },
  { d: 'Tue', w: 'w-2/5' },
  { d: 'Wed', w: 'w-4/5' },
  { d: 'Thu', w: 'w-0' },
  { d: 'Fri', w: 'w-1/2' },
  { d: 'Sat', w: 'w-full' },
  { d: 'Sun', w: 'w-1/4' },
];

const TOPICS = [
  { t: 'Variables', s: 'Known', w: 'w-full' },
  { t: 'Functions', s: 'Learning', w: 'w-1/2' },
  { t: 'Loops', s: 'Learning', w: 'w-1/3' },
  { t: 'Lists', s: 'To learn', w: 'w-[6%]' },
];

const card = 'flex h-full flex-col rounded-lg border border-border bg-surface p-5';
const micro = 'font-mono text-micro uppercase tracking-[0.1em] text-muted-fg';

export function ProgressSection() {
  const cells = [];
  for (let d = 0; d < 7; d++) for (let w = 0; w < WEEKS; w++) cells.push(<span key={`${d}-${w}`} className={`aspect-square rounded-[3px] ${LEVELS[level(w, d)]}`} />);

  return (
    <section id="progress" aria-labelledby="progress-title" className="border-t border-border py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading id="progress-title" eyebrow="Progress and reflection" title="See your consistency, not a scoreboard.">
            Waypoint shows plain facts about what you have done, and asks you to look back on it. Once you have logged a session, your own progress views unlock.
          </SectionHeading>
        </Reveal>
        <div className="mt-6">
          <IllustrativeTag>Illustrative example, not real data</IllustrativeTag>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-12" aria-label="Illustrative progress views">
          <Reveal className="lg:col-span-7">
            <div className={card}>
              <p className={micro}>Consistency · 16 weeks</p>
              <div className="mt-4 grid max-w-xl gap-[3px]" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }} aria-hidden="true">
                {cells}
              </div>
              <p className="mt-4 text-caption text-muted-fg">Darker squares are days with more practice. A streak bar marks milestones at 3, 7, 14, 30, 60, 100, 200 and 365 days.</p>
            </div>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-5">
            <div className={card}>
              <p className={micro}>Practice history · one week</p>
              <ul className="mt-4 space-y-2.5" aria-hidden="true">
                {DAYS.map((d) => (
                  <li key={d.d} className="flex items-center gap-3 text-caption text-muted-fg">
                    <span className="w-8 font-mono">{d.d}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span className={`mk-grow block h-full rounded-full bg-fg ${d.w}`} />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-caption text-muted-fg">Every session stays editable in History.</p>
            </div>
          </Reveal>

          <Reveal delay={60} className="lg:col-span-5">
            <div className={card}>
              <p className={micro}>Topic progress</p>
              <ul className="mt-4 space-y-3.5">
                {TOPICS.map((t) => (
                  <li key={t.t}>
                    <div className="flex items-baseline justify-between text-small">
                      <span className="font-medium text-fg">{t.t}</span>
                      <span className="font-mono text-micro uppercase tracking-[0.1em] text-muted-fg">{t.s}</span>
                    </div>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className={`mk-grow block h-full rounded-full bg-fg ${t.w}`} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={140} className="lg:col-span-7">
            <div className={`${card} justify-between`}>
              <div>
                <p className={micro}>Weekly reflection</p>
                <p className="mt-4 text-xl font-medium leading-snug tracking-tight text-fg sm:text-2xl">What felt easier this week than it did last week?</p>
                <div className="mt-5 rounded-md border border-dashed border-border bg-bg p-3 text-small text-muted-fg">Write a few lines. They feed back into what Waypoint suggests next.</div>
              </div>
              <p className="mt-5 flex items-center gap-2 text-caption text-muted-fg">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-signal" />
                Prompts like this come with the weekly review.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

import Link from 'next/link';
import { Reveal } from './reveal';
import { CONTAINER, SectionHeading } from './shared';

const STEPS = [
  { n: '01', title: 'Choose a direction', body: 'Pick something you want to learn or make. Start from a template for your area, or from a blank page.' },
  { n: '02', title: 'Build your path', body: 'Add topics and say what each one needs first. The map shows what is ready to start, and AI can propose a map for you to review.' },
  { n: '03', title: 'Learn and practise', body: 'Study a topic, then log short practice sessions. Waypoint suggests what to do next, with the reasons.' },
  { n: '04', title: 'Create something meaningful', body: 'Turn what you know into a project. Your notes, goals and resources stay linked to the topics behind it.' },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="border-t border-border bg-muted/50 py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading id="how-title" eyebrow="How it works" title="Four steps, in plain language.">
            No setup maze. You decide what to learn and Waypoint keeps the rest in order.
          </SectionHeading>
        </Reveal>
        <ol className="mt-14 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.n} className="bg-bg">
              <Reveal delay={i * 90} className="h-full p-6 sm:p-7">
                <p className="font-display text-5xl font-bold leading-none text-fg" aria-hidden="true">
                  {s.n}
                </p>
                <h3 className="mt-6 text-lg font-semibold tracking-tight text-fg">
                  <span className="sr-only">Step {s.n}: </span>
                  {s.title}
                </h3>
                <p className="mt-2 text-small leading-relaxed text-muted-fg sm:text-sm">{s.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const STAGES = [
  { title: 'Interest', body: 'Something you want to understand or make.' },
  { title: 'Learning path', body: 'Topics arranged by what you need first.' },
  { title: 'Topics', body: 'A lesson and self-test for each one.' },
  { title: 'Practice', body: 'Short sessions you log, so suggestions fit you.' },
  { title: 'Knowledge', body: 'Notes in your words, linked together.' },
  { title: 'Creation', body: 'A project that proves what you have learned.' },
];

export function Journey() {
  return (
    <section id="journey" aria-labelledby="journey-title" className="border-t border-border py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading id="journey-title" eyebrow="Your learning journey" title="From a spark of interest to something you made.">
            Each stage hands something to the next, so nothing you learn is left on its own.
          </SectionHeading>
        </Reveal>

        <Reveal className="mt-14">
          <ol className="relative grid gap-0 lg:grid-cols-6 lg:gap-4">
            {/* The route line: vertical on small screens, horizontal on large ones. */}
            <span aria-hidden="true" className="absolute bottom-3 left-[11px] top-3 w-px bg-border lg:hidden" />
            <span aria-hidden="true" className="absolute left-3 right-3 top-[11px] hidden h-px bg-border lg:block" />
            <span aria-hidden="true" className="mk-grow absolute left-3 right-3 top-[11px] hidden h-px origin-left bg-fg lg:block" />
            {STAGES.map((s, i) => {
              const last = i === STAGES.length - 1;
              return (
                <li key={s.title} className="relative flex gap-4 pb-8 last:pb-0 lg:block lg:pb-0">
                  <span aria-hidden="true" className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border bg-bg ${last ? 'border-signal' : 'border-fg'}`}>
                    <span className={`block h-2 w-2 rounded-full ${last ? 'bg-signal' : 'bg-fg'}`} />
                  </span>
                  <div className="lg:mt-5">
                    <p className="font-mono text-label text-muted-fg">
                      <span className="sr-only">Stage </span>
                      {String(i + 1).padStart(2, '0')}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-fg">{s.title}</h3>
                    <p className="mt-1 text-small leading-relaxed text-muted-fg">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </div>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
      <div className="mx-auto max-w-page-wide overflow-hidden rounded-lg bg-accent px-6 py-16 text-accent-fg sm:px-12 sm:py-24">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 id="closing-title" className="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Your next idea could become something extraordinary<span className="text-signal">.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-accent-fg/75 sm:text-lg">
              Start with something you want to learn. Build the knowledge, practise the skills and create something meaningful along the way.
            </p>
            <Link href="/signup" className="mt-9 inline-flex items-center justify-center rounded-md bg-accent-fg px-7 py-3.5 text-sm font-medium text-accent transition hover:opacity-85 active:scale-[0.985]">
              Start learning with Waypoint
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

import type { ReactNode } from 'react';
import { Reveal } from './reveal';
import { Check, CONTAINER, IllustrativeTag, SectionHeading, SignalDot } from './shared';

interface Capability {
  id: string;
  index: string;
  name: string;
  line: string;
  points: string[];
  visual: ReactNode;
}

const panel = 'rounded-lg border border-border bg-surface p-4 sm:p-5';
const micro = 'font-mono text-micro uppercase tracking-[0.1em] text-muted-fg';

const CAPABILITIES: Capability[] = [
  {
    id: 'learn',
    index: '01',
    name: 'Learn',
    line: 'A map of what to learn, and a lesson for each stop on it.',
    points: [
      'A learning map drawn as lanes, with topics ordered by what you need first (prerequisites).',
      'Study lessons for each topic, read step by step, with self-test cards and quizzes.',
      'Lessons taught only from material you add: links, pasted text or PDFs.',
      'Domain templates to start from: music, programming, languages, fitness, writing, design, cooking, science, business and photography.',
    ],
    visual: (
      <div className={panel}>
        <div className="flex items-center justify-between">
          <p className={micro}>Study · Functions</p>
          <span className={micro}>Step 2 of 4</span>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i < 2 ? 'bg-fg' : 'bg-border'}`} />
          ))}
        </div>
        <p className="mt-5 text-sm font-medium text-fg">What does a function return if it never says return?</p>
        <ul className="mt-3 space-y-2 text-small">
          {['Nothing at all', 'None', 'An error'].map((o, i) => (
            <li key={o} className={`flex items-center gap-2.5 rounded-md border px-3 py-2 ${i === 1 ? 'border-fg bg-muted text-fg' : 'border-border text-muted-fg'}`}>
              <span className={`h-3 w-3 rounded-full border ${i === 1 ? 'border-fg bg-fg' : 'border-muted-fg'}`} />
              {o}
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    id: 'practice',
    index: '02',
    name: 'Practice',
    line: 'Short sessions you log, and a next step that adapts to them.',
    points: [
      'A practice timer, and sessions logged with minutes, how it felt and which topics it touched.',
      'One "Do this next" suggestion plus a few alternatives that fit the time you have, each with its reasons.',
      'A weekly review and reflection prompts so the week feeds back into what comes next.',
      'A 16-week activity grid and streak milestones, once you have logged a first session.',
    ],
    visual: (
      <div className={panel}>
        <p className={micro}>Do this next</p>
        <div className="mt-3 flex items-start gap-3 rounded-md border border-border bg-bg p-3">
          <SignalDot className="mt-1.5" />
          <div>
            <p className="text-sm font-medium text-fg">Practise Loops</p>
            <p className="text-small text-muted-fg">15 min · picks up where you stopped</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-md border border-border px-3 py-2.5">
          <span className="font-mono text-xl tabular-nums text-fg">15:00</span>
          <span className="rounded-md bg-accent px-3 py-1.5 text-small font-medium text-accent-fg">Start timer</span>
        </div>
        <div className="mt-3 flex gap-1.5 text-caption text-muted-fg">
          {['Hard', 'Okay', 'Good'].map((f, i) => (
            <span key={f} className={`rounded-full border px-2.5 py-0.5 ${i === 2 ? 'border-fg text-fg' : 'border-border'}`}>
              {f}
            </span>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'knowledge',
    index: '03',
    name: 'Knowledge',
    line: 'Notes in your own words, linked to the topics they explain.',
    points: [
      'Topic notes in Markdown with [[links]] between them, plus code, Mermaid diagrams, flow and table blocks.',
      'Quick capture from anywhere (press c) into an inbox you triage one item at a time.',
      'Search across everything with Cmd/Ctrl+K, and side notes that remember the page they were written on.',
      'Resources saved against the topics they help with.',
    ],
    visual: (
      <div className={panel}>
        <p className={micro}>Note · Functions</p>
        <p className="mt-3 text-sm leading-relaxed text-fg">
          A function names a recipe. It builds on <span className="rounded-sm bg-muted px-1 font-mono text-small text-info">[[Variables]]</span> and unlocks <span className="rounded-sm bg-muted px-1 font-mono text-small text-info">[[Lists]]</span>.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-border bg-bg p-3 font-mono text-caption text-muted-fg">
          <span className="rounded border border-border bg-surface px-2 py-1 text-fg">input</span>
          <span aria-hidden="true">→</span>
          <span className="rounded border border-border bg-surface px-2 py-1 text-fg">function</span>
          <span aria-hidden="true">→</span>
          <span className="rounded border border-border bg-surface px-2 py-1 text-fg">result</span>
        </div>
        <table className="mt-3 w-full text-left text-caption">
          <tbody className="divide-y divide-border">
            {[
              ['print()', 'shows a value'],
              ['len()', 'counts items'],
            ].map(([a, b]) => (
              <tr key={a}>
                <td className="py-1.5 pr-3 font-mono text-fg">{a}</td>
                <td className="py-1.5 text-muted-fg">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'create',
    index: '04',
    name: 'Create',
    line: 'Goals, resources and projects, tied back to what you know.',
    points: [
      'Goals that say where you are heading, and projects linked to the topics they need.',
      'Creations: the things you make along the way, kept with the knowledge behind them.',
      'A resource shelf for the books, links and files you rely on.',
      'Everything you make stays exportable: a full JSON export, a notes zip and a files zip.',
    ],
    visual: (
      <div className={panel}>
        <p className={micro}>Project</p>
        <p className="mt-2 text-base font-semibold text-fg">Habit tracker</p>
        <p className="mt-1 text-small text-muted-fg">Built on topics you have practised.</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['Variables', 'Functions', 'Lists', 'Files'].map((t) => (
            <span key={t} className="rounded-full border border-border px-2.5 py-0.5 text-caption text-fg">
              {t}
            </span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-caption">
          <div className="rounded-md border border-border bg-bg p-2.5">
            <p className={micro}>Goal</p>
            <p className="mt-1 text-fg">Build one small tool</p>
          </div>
          <div className="rounded-md border border-border bg-bg p-2.5">
            <p className={micro}>Resource</p>
            <p className="mt-1 text-fg">Docs bookmark</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'ask',
    index: '05',
    name: 'Ask',
    line: 'Help where you are working, only when you want it.',
    points: [
      'Contextual AI help on the topic or page you are looking at, instead of a blank chat box.',
      'AI-proposed maps: you review each proposed topic, apply what you like, and undo it afterwards.',
      'Works only once you connect an AI service of your own. Every AI feature also has a by-hand mode: copy the prompt to any chatbot and paste the reply back.',
    ],
    visual: (
      <div className={panel}>
        <div className="flex items-center justify-between">
          <p className={micro}>Ask · on Loops</p>
          <IllustrativeTag />
        </div>
        <div className="mt-3 space-y-2 text-small">
          <p className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-accent px-3 py-2 text-accent-fg">Explain a for-loop with a real-life example.</p>
          <p className="w-fit max-w-[90%] rounded-lg rounded-bl-sm border border-border bg-bg px-3 py-2 text-fg">Think of dealing cards: one action, repeated for each card in the deck.</p>
        </div>
        <p className="mt-3 text-caption text-muted-fg">Proposed changes are shown for review before anything is saved.</p>
      </div>
    ),
  },
];

export function Capabilities() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-border py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading id="features-title" eyebrow="What is inside" title="Everything you learn, connected.">
            Five parts of one system. A topic you study can have notes, practice sessions and a project attached to it, and each of them points back to the others.
          </SectionHeading>
        </Reveal>

        <div className="mt-14 divide-y divide-border border-y border-border">
          {CAPABILITIES.map((c, i) => (
            <Reveal key={c.id}>
              <article id={c.id} aria-labelledby={`${c.id}-title`} className="grid gap-8 py-12 sm:py-14 lg:grid-cols-12 lg:gap-14">
                <div className={`min-w-0 lg:col-span-6 ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
                  <p className="font-mono text-label text-muted-fg">
                    <span className="text-signal">{c.index}</span> / 05
                  </p>
                  <h3 id={`${c.id}-title`} className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                    {c.name}
                  </h3>
                  <p className="mt-2 text-base text-muted-fg sm:text-lg">{c.line}</p>
                  <ul className="mt-6 space-y-3 text-small leading-relaxed text-fg sm:text-sm">
                    {c.points.map((p) => (
                      <li key={p} className="flex gap-3">
                        <Check />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`min-w-0 lg:col-span-6 ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                  <div aria-hidden="true" className="dot-field relative rounded-lg border border-border bg-bg p-4 sm:p-8">
                    <div className="mx-auto max-w-md">{c.visual}</div>
                    <span className="absolute right-3 top-3">{c.id === 'ask' ? null : <IllustrativeTag />}</span>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

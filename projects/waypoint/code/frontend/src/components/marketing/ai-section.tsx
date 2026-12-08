import { Reveal } from './reveal';
import { CONTAINER, IllustrativeTag, SectionHeading } from './shared';

const EXAMPLES = [
  { id: 'explain', label: 'Explain differently', context: 'On: Recursion', ask: 'I do not get recursion. Explain it another way.', reply: 'Picture two mirrors facing each other. Each reflection contains a smaller copy of the same scene, until it stops. A recursive function does the same, and needs a point where it stops.' },
  { id: 'quiz', label: 'Generate a quiz', context: 'On: Lists', ask: 'Quiz me on lists, three questions.', reply: '1. How do you get the last item of a list?  2. What does append() change?  3. What is the difference between a list and a tuple?' },
  { id: 'note', label: 'Improve a note', context: 'On: a note about Loops', ask: 'Tighten my note and suggest links.', reply: 'Proposed: a clearer first sentence, plus links to [[Lists]] and [[Functions]]. Nothing is changed until you accept.' },
  { id: 'project', label: 'Plan a project', context: 'On: Habit tracker', ask: 'Break this project into first steps.', reply: 'Draft steps: store habits in a file, add a command to mark one done, show a weekly summary. Edit them, then save.' },
  { id: 'gaps', label: 'Identify gaps', context: 'On: the Python map', ask: 'What am I missing before I build this?', reply: 'You have no topic yet for reading files, which the project needs. Proposed: add "Files" after "Functions". Review it first.' },
];

const FACTS = [
  { title: 'Optional', body: 'Waypoint works fully without AI. AI features switch on only when you connect an AI service with your own key.' },
  { title: 'Your choice of service', body: 'Gemini, Groq, OpenRouter, Anthropic, OpenAI, Mistral, DeepSeek, Together, Ollama, LM Studio, or any OpenAI-compatible server.' },
  { title: 'Always a by-hand mode', body: 'Every AI feature can be done without a connection: copy the prompt to any chatbot, then paste the reply back.' },
  { title: 'You stay in charge', body: 'AI proposals are shown for review before anything is saved, and an applied proposal can be undone.' },
];

export function AiSection() {
  return (
    <section id="ai" aria-labelledby="ai-title" className="border-t border-border bg-muted/50 py-20 sm:py-28">
      <div className={CONTAINER}>
        <Reveal>
          <SectionHeading id="ai-title" eyebrow="AI companion" title="Help in context, on your terms.">
            Instead of a blank chat box, the companion starts from the topic, note or project you have open. It is a helper, not a requirement.
          </SectionHeading>
        </Reveal>

        <dl className="mt-12 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.title} className="bg-bg p-5">
              <dt className="text-sm font-semibold text-fg">{f.title}</dt>
              <dd className="mt-2 text-small leading-relaxed text-muted-fg">{f.body}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-14 flex flex-wrap items-center gap-3">
          <h3 className="text-lg font-semibold text-fg">What asking can look like</h3>
          <IllustrativeTag>Illustrative conversations</IllustrativeTag>
        </div>
        <p className="mt-2 max-w-2xl text-small text-muted-fg">These are written examples, not recorded output. Real replies depend on the AI service you connect.</p>

        <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.map((e, i) => (
            <li key={e.id} className={i === EXAMPLES.length - 1 ? 'md:col-span-2 lg:col-span-1' : ''}>
              <Reveal delay={(i % 3) * 80} className="h-full">
                <article aria-labelledby={`ai-${e.id}`} className="flex h-full flex-col rounded-lg border border-border bg-surface p-5 transition-colors hover:border-fg/40">
                  <div className="flex items-start justify-between gap-3">
                    <h4 id={`ai-${e.id}`} className="text-sm font-semibold text-fg">
                      {e.label}
                    </h4>
                    <span className="font-mono text-micro uppercase tracking-[0.1em] text-muted-fg">Illustrative</span>
                  </div>
                  <p className="mt-1 font-mono text-micro uppercase tracking-[0.1em] text-muted-fg">{e.context}</p>
                  <div className="mt-4 space-y-2 text-small leading-relaxed">
                    <p className="ml-auto w-fit max-w-[92%] rounded-lg rounded-br-sm bg-accent px-3 py-2 text-accent-fg">{e.ask}</p>
                    <p className="w-fit max-w-[96%] rounded-lg rounded-bl-sm border border-border bg-bg px-3 py-2 text-fg">{e.reply}</p>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { Reveal } from './reveal';
import { CONTAINER, SectionHeading } from './shared';

export const FAQ_ITEMS = [
  { q: 'Who is Waypoint for?', a: 'One learner. Waypoint is a personal system with a single owner account. It is built for your own learning and making, not for classrooms or teams.' },
  { q: 'Where does my data live?', a: 'On the server and database that run your copy of Waypoint. If you use AI, the text you send for a request goes to the AI service you chose, under that service’s terms.' },
  { q: 'Can I take my data out?', a: 'Yes. You can download a full JSON export, a zip of your notes and a zip of your files, and you can delete your account. Importing an export back in is not built yet.' },
  { q: 'What if I forget my password?', a: 'There is no email service, so there is no reset email. Instead you create a one-time recovery code in Settings and keep it somewhere safe. If you lose that too, whoever runs your server can reset the password with an admin command.' },
  { q: 'Is it free?', a: 'Waypoint has no subscription or paywall built in. You run it yourself. If you connect an AI service, that provider may charge you under its own terms.' },
  { q: 'Do I need AI to use it?', a: 'No. The map, lessons, notes, practice, goals and projects all work without it. AI features appear to help only when you connect a service, and each one also has a by-hand mode: copy the prompt to any chatbot and paste the reply back.' },
  { q: 'Which AI services can I connect?', a: 'Bring your own key for Gemini, Groq, OpenRouter, Anthropic, OpenAI, Mistral, DeepSeek or Together, or point Waypoint at Ollama, LM Studio or any OpenAI-compatible server. Keys are stored encrypted.' },
  { q: 'Will AI change my notes or map by itself?', a: 'No. AI output is validated and shown as a proposal. You review it, apply what you want, and can undo it afterwards.' },
  { q: 'What is a space?', a: 'A space is one area of learning, such as Python or Guitar. Topics, notes, goals, projects and sessions belong to a space, and you can switch between spaces or add another whenever you like.' },
  { q: 'What is not built?', a: 'Collaboration and sharing, native mobile apps, audio transcription and meaning-based (vector) search do not exist. Waypoint is a web app that you can also open in a phone browser.' },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-border py-20 sm:py-28">
      <div className={`${CONTAINER} grid gap-12 lg:grid-cols-12`}>
        <Reveal className="lg:col-span-4">
          <SectionHeading id="faq-title" eyebrow="FAQ" title="Straight answers.">
            What Waypoint is, what it keeps, and what it does not do.
          </SectionHeading>
        </Reveal>
        <div className="lg:col-span-8">
          <ul className="divide-y divide-border border-y border-border">
            {FAQ_ITEMS.map((item) => (
              <li key={item.q}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 text-left text-base font-medium text-fg transition-colors marker:hidden hover:text-muted-fg [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span aria-hidden="true" className="relative h-4 w-4 shrink-0">
                      <span className="absolute left-0 top-1/2 h-px w-4 bg-current" />
                      <span className="absolute left-1/2 top-0 h-4 w-px bg-current transition-transform duration-200 group-open:scale-y-0" />
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-6 text-sm leading-relaxed text-muted-fg">{item.a}</p>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

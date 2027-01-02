import { useEffect, useState, type ReactNode } from 'react'
import { PORTFOLIO_URL, PORTFOLIO_WORK_URL, CONTACT_EMAIL, PORTFOLIO_CONTACT_URL } from './config'

// TODO(Aditya): state your exact role in this team project, then show it in the
// "Where this project stands" section and in the portfolio's src/data/projects.ts.

const WALKTHROUGH_MAIL = `mailto:${CONTACT_EMAIL}?subject=Compass%20walkthrough`

const LINKS = [
  { label: 'How it works', href: '#how' },
  { label: 'What you get', href: '#benefits' },
  { label: 'Compare', href: '#compare' },
  { label: 'Questions', href: '#questions' },
  { label: 'Contact', href: '#try' },
  // In the portfolio this goes back to the work list.
  { label: 'More projects', href: PORTFOLIO_WORK_URL },
]

function Logo() {
  return (
    <svg width={28} height={28} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx={14} cy={14} r={13} stroke="#4f46e5" strokeWidth={2} />
      <circle cx={14} cy={14} r={3} fill="#4f46e5" />
      <path d="M14 2v6M14 5l3 9" stroke="#4f46e5" strokeWidth={2} strokeLinecap="round" />
      <path d="M14 20v6M2 14h6M20 14h6" stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" strokeOpacity={0.4} />
    </svg>
  )
}

function Nav() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="nav">
      <div className="nav-row">
        <div className="brand">
          <Logo />
          <span className="brand-name">Compass</span>
          <a className="back-link" href={PORTFOLIO_URL} aria-label="Back to portfolio">
            <span aria-hidden="true">← </span>Portfolio
          </a>
        </div>
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="menu" className={open ? 'menu open' : 'menu'} aria-label="Page">
          {LINKS.map(({ label, href }) => (
            <a key={label} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

function Waveform() {
  return (
    <div className="waveform" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} style={{ animationDuration: `${1.8 + i * 0.1}s`, animationDelay: `${i * 0.12}s` }} />
      ))}
    </div>
  )
}

function Hero() {
  return (
    <section className="hero">
      <div className="hero-text">
        <h1>
          Get a <em>draft reply</em> for any support ticket
        </h1>
        <p>
          Compass is for small customer support teams. It keeps tickets, chats and calls in one place, and
          writes a first draft so you do not start from a blank box.
        </p>
        <div className="actions">
          <a className="btn" href={WALKTHROUGH_MAIL}>
            Ask for a walkthrough
          </a>
        </div>
      </div>

      <div className="hero-demo">
        <div className="pill">Example with made-up data</div>
        <Waveform />
        <div className="demo-card">
          <div className="demo-label">CUSTOMER</div>
          <p>"I have tried to reset my password for 30 minutes and nothing works."</p>
          <div className="demo-label accent">AI DRAFT, NOT SENT YET</div>
          <p>
            "I understand how frustrating that is. Let me help you reset it now. I will email you a new reset
            link."
          </p>
          <div className="demo-label">HELP ARTICLE IT FOUND</div>
          <p>How to reset your password</p>
        </div>
      </div>
    </section>
  )
}

function Section({
  id,
  tone = 'light',
  label,
  title,
  intro,
  children,
}: {
  id: string
  tone?: 'light' | 'white' | 'dark'
  label: string
  title: string
  intro?: string
  children: ReactNode
}) {
  return (
    <section id={id} className={`section ${tone}`} aria-labelledby={`${id}-title`}>
      <div className="wrap">
        <div className="section-head">
          <div className="section-label">{label}</div>
          <h2 id={`${id}-title`}>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}

const STEPS = [
  {
    title: 'A question comes in',
    body: 'A customer writes through a chat box on your website, or your team adds the ticket by hand.',
  },
  {
    title: 'You ask for a draft',
    body: 'The AI reads the conversation and any help articles that use the same words. You fix the draft and send it yourself.',
  },
  {
    title: 'You look back',
    body: 'Ask the AI to score how a ticket was handled and whether the customer sounded happy or upset.',
  },
]

const BENEFITS = [
  { accent: '#4f46e5', title: 'One list of tickets', body: 'Website messages, call-back requests and hand-added tickets sit together.' },
  { accent: '#10b981', title: 'Less typing', body: 'A suggested reply you can edit, in the tone you pick.' },
  { accent: '#f59e0b', title: 'Calls you can read', body: 'A call recording becomes written text, a short summary and a quality score after the call ends.' },
  { accent: '#f43f5e', title: 'Live chat', body: 'Talk with a visitor on your website while they are still there.' },
  { accent: '#818cf8', title: 'Your choice of AI', body: 'Use OpenAI, Anthropic or Groq for written tasks, or a free model on your own computer with Ollama.' },
  { accent: '#64748b', title: 'Call from the browser', body: 'Phone a customer without a desk phone. This needs a paid Twilio account; without one, calls are only simulated.' },
]

// Prices and features read from each product's own pages on 2 January 2027.
const OTHERS = [
  {
    name: 'Zendesk',
    good: 'A mature help desk with phone support, a help centre and optional AI add-ons.',
    price: 'Suite Team: US$55 per agent a month, paid yearly. AI helper for agents is a US$50 add-on on higher plans.',
    pick: 'You run a larger team and want one well-established supplier.',
    url: 'https://www.zendesk.com/pricing/',
  },
  {
    name: 'Freshdesk',
    good: 'Ticketing with a help centre and an AI agent that answers customers.',
    price: 'Growth: $19 per agent a month, billed yearly. AI helper for agents: $29 more, on Pro and above.',
    pick: 'You want a lower-cost hosted help desk.',
    url: 'https://www.freshworks.com/freshdesk/pricing/',
  },
  {
    name: 'Intercom',
    good: 'Website chat, shared inbox and an AI agent called Fin.',
    price: 'Essential is listed at $29, shown as $19 for new customers, per seat a month. Fin costs $0.99 per outcome.',
    pick: 'Website chat is your main channel.',
    url: 'https://www.intercom.com/pricing',
  },
  {
    name: 'Chatwoot',
    good: 'Free, open-source (anyone can read and run the code). Covers website chat, email, WhatsApp and more.',
    price: 'Run it yourself for $0 without AI or calls, or $19 per agent a month with them.',
    pick: 'You want to host your own help desk for real customers today.',
    url: 'https://www.chatwoot.com/pricing/self-hosted-plans',
  },
]

const QUESTIONS = [
  {
    q: 'Can my business use it today?',
    a: 'No. It is a hackathon prototype. It has known security gaps and unfinished screens, so please do not put real customer details in it.',
  },
  {
    q: 'Does the AI send replies by itself?',
    a: 'No. It writes a draft when you ask. A person reads it and presses send.',
  },
  {
    q: 'What happens to personal details?',
    a: 'Compass saves a second copy of messages with email addresses, phone numbers and card numbers hidden. The original is also kept, and the AI service you choose receives the original words. It is not certified under any privacy law.',
  },
  {
    q: 'What does not work yet?',
    a: 'Reply-deadline warnings do not start for real tickets, the mood heat map shows sample data, and the coaching-plan button does nothing.',
  },
  {
    q: 'Did one person build it?',
    a: 'No. It was a team project.',
  },
]

const TECH = [
  { area: 'Screens', items: 'Next.js, React, TypeScript, Tailwind CSS' },
  { area: 'Server', items: 'Python, FastAPI, SQLAlchemy' },
  { area: 'Data', items: 'PostgreSQL (database). Redis and Celery (a queue for slow jobs, such as turning calls into text).' },
  { area: 'AI', items: 'OpenAI, Anthropic, Groq or Ollama for text. Whisper, through OpenAI or Groq, for speech to text.' },
  { area: 'Phone', items: 'Twilio, a paid service that connects calls over the internet.' },
]

export default function App() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />

        <Section id="how" tone="white" label="HOW IT WORKS" title="Three steps">
          <ol className="grid three">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card top">
                <div className="step-number">0{i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="benefits" label="WHAT YOU GET" title="Less hunting, less typing">
          <ul className="grid three">
            {BENEFITS.map((b) => (
              <li key={b.title} className="card side" style={{ borderLeftColor: b.accent }}>
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="compare"
          tone="white"
          label="COMPARE"
          title="Already using something else?"
          intro="For real customers, pick one of these. They are finished, supported products. Compass is a prototype."
        >
          <table className="compare">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">What it does well</th>
                <th scope="col">Price</th>
                <th scope="col">Choose it if</th>
              </tr>
            </thead>
            <tbody>
              {OTHERS.map((o) => (
                <tr key={o.name}>
                  <th scope="row">
                    <a href={o.url} target="_blank" rel="noreferrer">
                      {o.name}
                    </a>
                  </th>
                  <td data-label="Does well">{o.good}</td>
                  <td data-label="Price">{o.price}</td>
                  <td data-label="Choose it if">{o.pick}</td>
                </tr>
              ))}
              <tr className="ours">
                <th scope="row">Compass</th>
                <td data-label="Does well">
                  Lets you pick the AI company, or a model on your own computer. Chatwoot's self-hosted page names
                  only OpenAI.
                </td>
                <td data-label="Price">Not sold. AI and phone services you connect may charge you.</td>
                <td data-label="Choose it if">You want to see how such a tool can be built.</td>
              </tr>
            </tbody>
          </table>
          <p className="note">Prices checked on 2 January 2027 on the linked pages. They can change.</p>
        </Section>

        <Section id="status" label="WHERE THIS PROJECT STANDS" title="Hackathon prototype, built by a team">
          <p className="card side status" style={{ borderLeftColor: '#f59e0b' }}>
            Compass was made by a team for a hackathon (a short building contest). It has no real customers. Names,
            messages and numbers on this page are made up.
          </p>
        </Section>

        <Section id="questions" tone="white" label="QUESTIONS" title="Common questions">
          <div className="faq">
            {QUESTIONS.map(({ q, a }) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </Section>

        <section id="try" className="cta" aria-labelledby="try-title">
          <h2 id="try-title">Want to see it?</h2>
          <p>There is no public demo. Write to me and I will walk you through it.</p>
          <div className="actions">
            <a className="btn light" href={WALKTHROUGH_MAIL}>
              Email {CONTACT_EMAIL}
            </a>
            <a className="btn outline" href={PORTFOLIO_CONTACT_URL}>
              Use the portfolio contact section
            </a>
          </div>
        </section>

        <Section id="details" label="FOR DEVELOPERS" title="Technical details">
          <dl className="tech">
            {TECH.map((t) => (
              <div key={t.area}>
                <dt>{t.area}</dt>
                <dd>{t.items}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </main>

      <footer className="footer">
        <div className="wrap footer-row">
          <span>Compass · A team hackathon project · Page by Aditya Rai</span>
          <span className="footer-links">
            <a href={PORTFOLIO_URL}>Back to portfolio</a>
            <a href={PORTFOLIO_WORK_URL}>More projects</a>
          </span>
        </div>
      </footer>
    </>
  )
}

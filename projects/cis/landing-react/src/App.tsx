import { useState, useEffect, useRef, type ReactNode, type FormEvent } from 'react'
import { PORTFOLIO_URL, PORTFOLIO_WORK_URL } from './config'

// ── Intersection observer hook ─────────────────────────────────────────────
function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect() } },
      { threshold }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])
  return { ref, inView }
}

// ── Waveform bars ──────────────────────────────────────────────────────────
function Waveform({ count = 7, color = '#4f46e5', height = 40 }: { count?: number; color?: string; height?: number }) {
  return (
    <div className="flex items-center gap-[3px]" style={{ height }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{
          width: 4, height: '100%', backgroundColor: color, borderRadius: 2,
          transformOrigin: 'center',
          animation: `waveBar ${1.8 + i * 0.1}s ease-in-out ${i * 0.12}s infinite`,
        }} />
      ))}
    </div>
  )
}

// ── Animated section wrapper ───────────────────────────────────────────────
function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const { ref, inView } = useInView()
  return (
    <div ref={ref} className={className} style={{
      opacity: inView ? 1 : 0,
      transform: inView ? 'translateY(0)' : 'translateY(28px)',
      transition: `opacity 0.4s ease ${delay}ms, transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94) ${delay}ms`,
    }}>
      {children}
    </div>
  )
}

// ── Animated bar ───────────────────────────────────────────────────────────
function AnimatedBar({ pct, color, label, tickets, delay, inView }: { pct: number; color: string; label: string; tickets: string; delay: number; inView: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span style={{ fontSize: 12, color: '#94a3b8', fontFamily: 'Inter, sans-serif' }}>{label}</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0', fontFamily: 'Inter, sans-serif' }}>{tickets}</span>
      </div>
      <div style={{ background: '#1e293b', borderRadius: 4, height: 8, overflow: 'hidden' }}>
        <div style={{
          height: '100%', backgroundColor: color, borderRadius: 4,
          width: inView ? `${pct}%` : '0%',
          transition: `width 0.7s cubic-bezier(0.25,0.46,0.45,0.94) ${delay}ms`,
        }} />
      </div>
    </div>
  )
}

// ── Circular gauge ─────────────────────────────────────────────────────────
function CircularGauge({ value, color, label, inView }: { value: number; color: string; label: string; inView: boolean }) {
  const r = 36; const circ = 2 * Math.PI * r
  const [displayed, setDisplayed] = useState(0)
  useEffect(() => {
    if (!inView) return
    let i = 0; const dur = 900; const begin = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - begin) / dur, 1)
      setDisplayed(Math.round(t * value))
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [inView, value])
  return (
    <div className="flex flex-col items-center gap-2">
      <div style={{ position: 'relative', width: 88, height: 88 }}>
        <svg width={88} height={88} viewBox="0 0 88 88">
          <circle cx={44} cy={44} r={r} fill="none" stroke="#1e293b" strokeWidth={8} />
          <circle cx={44} cy={44} r={r} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={inView ? circ * (1 - value / 100) : circ}
            transform="rotate(-90 44 44)"
            style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.34,1.56,0.64,1)' }}
            filter={`drop-shadow(0 0 6px ${color}88)`}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc', fontFamily: 'Inter, sans-serif' }}>{displayed}</span>
        </div>
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b', fontFamily: 'Inter, sans-serif', textAlign: 'center' }}>{label}</span>
    </div>
  )
}

// ── Typed text simulation ──────────────────────────────────────────────────
function TypedText({ text, inView, delay = 0, speed = 45, style = {} }: { text: string; inView: boolean; delay?: number; speed?: number; style?: React.CSSProperties }) {
  const [shown, setShown] = useState('')
  useEffect(() => {
    if (!inView) return
    setShown(''); let i = 0
    const t = setTimeout(() => {
      const id = setInterval(() => { i++; setShown(text.slice(0, i)); if (i >= text.length) clearInterval(id) }, speed)
      return () => clearInterval(id)
    }, delay)
    return () => clearTimeout(t)
  }, [inView, text, delay, speed])
  return (
    <span style={style}>
      {shown}
      {shown.length < text.length && inView && (
        <span style={{ animation: 'blink 0.8s step-end infinite', borderRight: '2px solid #818cf8' }}>&nbsp;</span>
      )}
    </span>
  )
}

function SectionLabel({ children, center = false }: { children: ReactNode; center?: boolean }) {
  return (
    <div style={{
      fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#4f46e5',
      letterSpacing: '0.1em', textTransform: 'uppercase' as const,
      textAlign: center ? 'center' as const : 'left' as const,
    }}>{children}</div>
  )
}

// ── Nav ────────────────────────────────────────────────────────────────────
function Nav() {
  const [scrolled, setScrolled] = useState(false)
  // On narrow screens the six links do not fit in one row, so they move into a menu.
  const [narrow, setNarrow] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const update = () => {
      setNarrow(mq.matches)
      if (!mq.matches) setOpen(false)
    }
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const links = [
    { label: 'Overview', href: '#overview' },
    { label: 'Features', href: '#features' },
    { label: 'Architecture', href: '#architecture' },
    { label: 'Development', href: '#development' },
    // In the portfolio this goes back to the work list.
    { label: 'More Projects', href: PORTFOLIO_WORK_URL },
    { label: 'Contact', href: '#contact' },
  ]

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, height: 72,
      display: 'flex', alignItems: 'center',
      backgroundColor: open ? '#f8fafc' : scrolled ? 'rgba(248,250,252,0.95)' : 'transparent',
      backdropFilter: scrolled ? 'blur(12px)' : 'none',
      borderBottom: scrolled || open ? '1px solid #e2e8f0' : '1px solid transparent',
      boxShadow: scrolled ? '0 4px 12px rgba(15,23,42,0.06)' : 'none',
      transition: 'all 0.25s ease', padding: narrow ? '0 20px' : '0 40px',
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width={28} height={28} viewBox="0 0 28 28" fill="none">
            <circle cx={14} cy={14} r={13} stroke="#4f46e5" strokeWidth={2} />
            <circle cx={14} cy={14} r={3} fill="#4f46e5" />
            <line x1={14} y1={2} x2={14} y2={8} stroke="#4f46e5" strokeWidth={2} strokeLinecap="round" />
            <line x1={14} y1={20} x2={14} y2={26} stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" strokeOpacity={0.4} />
            <line x1={2} y1={14} x2={8} y2={14} stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" strokeOpacity={0.4} />
            <line x1={20} y1={14} x2={26} y2={14} stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" strokeOpacity={0.4} />
            <line x1={14} y1={5} x2={17} y2={14} stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" />
          </svg>
          <div>
            <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, color: '#0f172a', lineHeight: 1 }}>Compass</div>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.2 }}>Navigating Support</div>
          </div>
          <a href={PORTFOLIO_URL} className="back-link" aria-label="Back to portfolio"
            style={{ marginLeft: 12, paddingLeft: 14, borderLeft: '1px solid #cbd5e1', fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#475569', textDecoration: 'none', whiteSpace: 'nowrap' }}>
            <span aria-hidden="true">← </span>{narrow ? 'Portfolio' : 'Back to portfolio'}
          </a>
        </div>

        {narrow ? (
          <button type="button" onClick={() => setOpen(o => !o)}
            aria-expanded={open} aria-controls="cis-menu" aria-label={open ? 'Close menu' : 'Open menu'}
            style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', background: 'transparent', border: '1px solid #cbd5e1', borderRadius: 8, cursor: 'pointer', color: '#0f172a' }}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'nowrap' }}>
            {links.map(({ label, href }) => (
              <a key={label} href={href}
                style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s', whiteSpace: 'nowrap' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#0f172a')}
                onMouseLeave={e => (e.currentTarget.style.color = '#475569')}>
                {label}
              </a>
            ))}
          </div>
        )}
      </div>
      {narrow && open && (
        <div id="cis-menu" style={{ position: 'absolute', top: 72, left: 0, right: 0, background: '#f8fafc', borderBottom: '1px solid #e2e8f0', boxShadow: '0 12px 24px rgba(15,23,42,0.08)', padding: '4px 20px 12px' }}>
          {links.map(({ label, href }) => (
            <a key={label} href={href} onClick={() => setOpen(false)}
              style={{ display: 'flex', alignItems: 'center', minHeight: 48, fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#0f172a', textDecoration: 'none', borderBottom: '1px solid #e2e8f0' }}>
              {label}
            </a>
          ))}
        </div>
      )}
    </nav>
  )
}

// ── Button components ──────────────────────────────────────────────────────
function PrimaryBtn({ children, large = false, href }: { children: ReactNode; large?: boolean; href?: string }) {
  const [hov, setHov] = useState(false)
  const style = {
    padding: large ? '16px 40px' : '13px 26px', borderRadius: 6,
    fontSize: 14, fontWeight: 600, fontFamily: 'Inter, sans-serif', cursor: 'pointer', border: 'none',
    backgroundColor: hov ? '#4f46e5' : '#0f172a', color: '#fff',
    transform: hov ? 'translateY(-2px)' : 'none',
    boxShadow: hov ? (large ? '0 12px 24px rgba(79,70,229,0.4)' : '0 8px 16px rgba(15,23,42,0.2)') : 'none',
    transition: 'all 0.2s ease', display: 'inline-block', textDecoration: 'none',
  }
  if (href) return <a href={href} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={style}>{children}</a>
  return <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={style}>{children}</button>
}

function SecondaryBtn({ children, dark = false, href }: { children: ReactNode; dark?: boolean; href?: string }) {
  const [hov, setHov] = useState(false)
  const style = {
    padding: '13px 26px', borderRadius: 6, fontSize: 14, fontWeight: 600,
    fontFamily: 'Inter, sans-serif', cursor: 'pointer',
    border: dark ? '2px solid #475569' : '1px solid #e2e8f0',
    backgroundColor: dark ? 'transparent' : (hov ? '#e2e8f0' : '#f1f5f9'),
    color: dark ? (hov ? '#a5b4fc' : '#f8fafc') : (hov ? '#4f46e5' : '#0f172a'),
    transition: 'all 0.2s ease', display: 'inline-block', textDecoration: 'none',
  }
  if (href) return <a href={href} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={style}>{children}</a>
  return <button onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={style}>{children}</button>
}

// ── Hero Section ───────────────────────────────────────────────────────────
function HeroSection() {
  const [sentimentIn, setSentimentIn] = useState(false)
  useEffect(() => { const t = setTimeout(() => setSentimentIn(true), 1400); return () => clearTimeout(t) }, [])

  return (
    <section id="overview" style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', paddingTop: 72 }}>
      <div style={{
        backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '80px 60px 80px 40px', maxWidth: 640, marginLeft: 'auto',
        animation: 'fadeUp 0.5s ease both',
      }}>
        {/* Personal project badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 28, width: 'fit-content',
          background: '#ede9fe', borderRadius: 20, padding: '6px 14px',
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4f46e5' }} />
          <div>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700, color: '#4f46e5', letterSpacing: '0.06em' }}>HACKATHON PROJECT</span>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#7c3aed', marginLeft: 8 }}>Built by Aditya Rai</span>
          </div>
        </div>

        <h1 style={{
          fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 52, fontWeight: 400,
          lineHeight: 1.15, color: '#0f172a', letterSpacing: '-0.02em', margin: '0 0 24px',
          animation: 'fadeUp 0.5s ease 0.1s both',
        }}>
          An enterprise AI platform, built to{' '}
          <em style={{ color: '#4f46e5', fontStyle: 'italic' }}>demonstrate</em>{' '}
          what's possible.
        </h1>

        <p style={{
          fontFamily: 'Inter, sans-serif', fontSize: 17, color: '#475569', lineHeight: 1.65,
          margin: '0 0 36px', animation: 'fadeUp 0.5s ease 0.2s both',
        }}>
          A production-style AI Support Intelligence prototype, built for a hackathon to demonstrate to demonstrate modern full-stack architecture, AI-powered workflows, voice intelligence, analytics, and enterprise user experience.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', animation: 'fadeUp 0.5s ease 0.3s both' }}>
          <PrimaryBtn href="#features">Explore the Product</PrimaryBtn>
          <SecondaryBtn href="#architecture">View Architecture</SecondaryBtn>
        </div>

        {/* Skill tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 24, animation: 'fadeUp 0.5s ease 0.42s both' }}>
          {['Enterprise AI Platform', 'Full Stack Development', 'AI Integration', 'System Design', 'Animations'].map(tag => (
            <span key={tag} style={{
              fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 500,
              background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 20,
              padding: '4px 12px', color: '#475569',
            }}>{tag}</span>
          ))}
        </div>
      </div>

      {/* Right — dark with animation */}
      <div style={{
        background: 'linear-gradient(120deg, #0f172a 0%, #1e1b4b 100%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 40, gap: 32, minHeight: '100%',
      }}>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
          <div style={{ position: 'relative', animation: 'scaleIn 0.4s ease both' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', background: 'rgba(79,70,229,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(79,70,229,0.4)',
            }}>
              <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 014.27 12a19.79 19.79 0 01-3.07-8.67A2 2 0 013.18 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.91 8.1a16 16 0 006 6l1.27-.54a2 2 0 012.11.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
              </svg>
            </div>
            <div style={{
              position: 'absolute', inset: -8, borderRadius: '50%',
              border: '1px solid rgba(79,70,229,0.25)',
              animation: 'pulse-ring 2s ease-out infinite',
            }} />
          </div>
          <div style={{ animation: 'fadeIn 0.5s ease 0.6s both', opacity: 0 }}>
            <Waveform count={9} color="#818cf8" height={48} />
          </div>
          <div style={{
            width: 240, background: 'rgba(255,255,255,0.04)', borderRadius: 10,
            padding: '16px 20px', border: '1px solid rgba(255,255,255,0.08)',
            opacity: sentimentIn ? 1 : 0, transform: sentimentIn ? 'translateY(0)' : 'translateY(12px)',
            transition: 'all 0.5s cubic-bezier(0.34,1.56,0.64,1)',
          }}>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', marginBottom: 14 }}>SENTIMENT ANALYSIS</div>
            {[{ label: 'Positive', pct: 78, color: '#10b981' }, { label: 'Negative', pct: 22, color: '#f43f5e' }].map(({ label, pct, color }) => (
              <div key={label} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94a3b8' }}>{label}</span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color }}>{pct}%</span>
                </div>
                <div style={{ background: '#1e293b', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{ height: '100%', backgroundColor: color, borderRadius: 4, width: sentimentIn ? `${pct}%` : '0%', transition: `width 0.7s cubic-bezier(0.34,1.56,0.64,1) ${label === 'Negative' ? '200ms' : '0ms'}` }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(79,70,229,0.12)',
            border: '1px solid rgba(79,70,229,0.3)', borderRadius: 20, padding: '6px 14px',
            opacity: sentimentIn ? 1 : 0, transition: 'opacity 0.4s ease 0.6s',
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#a5b4fc' }}>Illustrative sample data</span>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── About This Project ─────────────────────────────────────────────────────
function AboutProject() {
  const responsibilities = [
    'UI Design', 'Frontend Development', 'Backend APIs', 'AI Integration',
    'Database Design', 'Authentication', 'Deployment', 'Motion Design', 'System Architecture',
  ]
  return (
    <section id="about" style={{ backgroundColor: '#fff', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Reveal>
          <div style={{ marginBottom: 56 }}>
            <SectionLabel>CASE STUDY</SectionLabel>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 0', letterSpacing: '-0.01em' }}>About this Project</h2>
          </div>
        </Reveal>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 20 }}>
          <Reveal delay={0}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: '3px solid #4f46e5', borderRadius: 8, padding: 28 }}>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', marginBottom: 16 }}>PROJECT TYPE</div>
              <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 22, color: '#0f172a', marginBottom: 8 }}>Enterprise AI Platform</div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                A production-style AI support intelligence prototype, built for a hackathon to showcase engineering capabilities.
              </p>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: '3px solid #10b981', borderRadius: 8, padding: 28 }}>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', marginBottom: 16 }}>ROLE</div>
              <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 22, color: '#0f172a', marginBottom: 8 }}>Solo Full Stack Developer</div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Designed and built every layer — from system architecture and AI pipelines to UI animations.
              </p>
            </div>
          </Reveal>

          <Reveal delay={160}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: '3px solid #f59e0b', borderRadius: 8, padding: 28 }}>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', marginBottom: 16 }}>RESPONSIBILITIES</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {responsibilities.map(r => (
                  <span key={r} style={{
                    fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 500,
                    background: '#fff', border: '1px solid #e2e8f0', borderRadius: 20,
                    padding: '4px 12px', color: '#475569',
                  }}>{r}</span>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

// ── Problem Section ────────────────────────────────────────────────────────
function ProblemSection() {
  const cards = [
    {
      accent: '#f43f5e',
      icon: <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>,
      title: 'Agents struggle',
      body: 'Writing support replies from scratch, every time. Juggling 3+ channels simultaneously. No context on customer history or previous interactions. AI assistance? Non-existent.',
    },
    {
      accent: '#f59e0b',
      icon: <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx={12} cy={12} r={3} /></svg>,
      title: 'Supervisors are blind',
      body: "Quality reviews sample only 5% of interactions. SLA breaches discovered hours or days late. No visibility into recurring complaint patterns. Compliance violations? Flagged manually and inconsistently.",
    },
    {
      accent: '#f43f5e',
      icon: <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><line x1={4} y1={21} x2={4} y2={14} /><line x1={4} y1={10} x2={4} y2={3} /><line x1={12} y1={21} x2={12} y2={12} /><line x1={12} y1={8} x2={12} y2={3} /><line x1={20} y1={21} x2={20} y2={16} /><line x1={20} y1={12} x2={20} y2={3} /><line x1={1} y1={14} x2={7} y2={14} /><line x1={9} y1={8} x2={15} y2={8} /><line x1={17} y1={16} x2={23} y2={16} /></svg>,
      title: 'Integrations are fragmented',
      body: "Call system lives here, tickets there, dashboards elsewhere. No single source of truth for customer interactions. PII protection inconsistent across systems. One integration change breaks the pipeline.",
    },
  ]
  return (
    <section style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <SectionLabel center>THE PROBLEM SPACE</SectionLabel>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Support operations today</h2>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#475569' }}>Three audiences, three critical challenges this platform addresses</p>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }}>
          {cards.map((card, i) => <ProblemCard key={card.title} card={card} delay={i * 100} />)}
        </div>
      </div>
    </section>
  )
}

function ProblemCard({ card, delay }: { card: { accent: string; icon: ReactNode; title: string; body: string }; delay: number }) {
  const { ref, inView } = useInView()
  const [hov, setHov] = useState(false)
  return (
    <div ref={ref} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      background: '#f1f5f9', border: `1px solid ${hov ? card.accent : '#e2e8f0'}`,
      borderLeft: `4px solid ${card.accent}`, borderRadius: 8, padding: 28, minHeight: 280,
      transform: inView ? (hov ? 'translateY(-4px)' : 'none') : 'translateY(20px)',
      opacity: inView ? 1 : 0,
      boxShadow: hov ? '0 12px 32px rgba(15,23,42,0.1)' : '0 1px 4px rgba(15,23,42,0.04)',
      transition: `all 0.3s cubic-bezier(0.25,0.46,0.45,0.94) ${delay}ms`,
    }}>
      <div style={{ color: card.accent, marginBottom: 16 }}>{card.icon}</div>
      <h3 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 26, color: '#0f172a', margin: '0 0 12px' }}>{card.title}</h3>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#475569', lineHeight: 1.65, margin: 0 }}>{card.body}</p>
    </div>
  )
}

// ── Solution / Core Capabilities ───────────────────────────────────────────
function SolutionSection() {
  const { ref, inView } = useInView(0.1)
  const suggestion = "I understand how frustrating that is. Let me help you reset your password right now. I'll send you a unique reset link to your email."
  return (
    <section id="features" ref={ref} style={{ backgroundColor: '#0f172a', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{
          textAlign: 'center', marginBottom: 56,
          opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)', transition: 'all 0.4s ease',
        }}>
          <SectionLabel center>PRODUCT DEMO</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#f8fafc', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Core Product Capabilities</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#94a3b8' }}>Three integrated solutions built for three audiences</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }}>
          <FeatureColumn inView={inView} delay={0} badge="FOR AGENTS" title="AI Copilot for Agents" sub="Context-aware draft replies in real-time">
            <div style={{ background: '#0f172a', borderRadius: 6, padding: 16, fontSize: 13, fontFamily: 'Inter, sans-serif' }}>
              <div style={{ color: '#64748b', marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid #1e293b' }}>
                <span style={{ color: '#94a3b8' }}>Customer:</span>
                <span style={{ color: '#cbd5e1', marginLeft: 6 }}>"I've been trying to reset my password for 30 minutes and nothing works"</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <span style={{ background: '#4f46e5', color: '#fff', fontSize: 10, fontWeight: 600, borderRadius: 3, padding: '2px 7px', letterSpacing: '0.05em' }}>AI SUGGESTION</span>
              </div>
              <div style={{ color: '#e2e8f0', lineHeight: 1.6, minHeight: 64 }}>
                <TypedText text={suggestion} inView={inView} delay={600} speed={30} />
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <svg width={12} height={12} viewBox="0 0 12 12" fill="#10b981"><circle cx={6} cy={6} r={6} /></svg>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#10b981' }}>Sample: KB article match</span>
              </div>
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                {['How to Reset Your Password', 'Password Reset Failed? Try This'].map(k => (
                  <span key={k} style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#818cf8', cursor: 'pointer' }}>→ {k}</span>
                ))}
              </div>
            </div>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', lineHeight: 1.65, marginTop: 16 }}>
              AI-generated drafts in seconds. Confidence scoring. Integrated KB articles. Average response time cut to 5 minutes.
            </p>
          </FeatureColumn>

          <AnalyticsColumn inView={inView} />
          <VoiceColumn inView={inView} />
        </div>
      </div>
    </section>
  )
}

function FeatureColumn({ children, inView, delay, badge, title, sub }: { children: ReactNode; inView: boolean; delay: number; badge: string; title: string; sub: string }) {
  return (
    <div style={{
      background: '#1e293b', border: '1px solid rgba(79,70,229,0.3)', borderRadius: 8, padding: 28,
      opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)',
      transition: `all 0.4s ease ${delay}ms`,
    }}>
      <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#4f46e5', letterSpacing: '0.1em', marginBottom: 12 }}>{badge}</div>
      <h3 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 24, color: '#f8fafc', margin: '0 0 6px' }}>{title}</h3>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#64748b', margin: '0 0 20px' }}>{sub}</p>
      {children}
    </div>
  )
}

function AnalyticsColumn({ inView }: { inView: boolean }) {
  return (
    <FeatureColumn inView={inView} delay={120} badge="FOR SUPERVISORS" title="AI Analytics & Coaching" sub="Predictive alerts before problems escalate">
      <div style={{ background: '#0f172a', borderRadius: 6, padding: 16 }}>
        <CircularGauge value={67} color="#f59e0b" label="Churn Risk Score" inView={inView} />
        <div style={{ height: 1, background: '#1e293b', margin: '16px 0' }} />
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', marginBottom: 6 }}>SLA BREACH RISK</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 22, fontWeight: 700, color: '#f43f5e' }}>18h 42m</span>
            <span style={{ background: '#f43f5e', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 3, padding: '2px 7px', animation: 'blink 2s ease infinite' }}>3 ALERTS</span>
          </div>
          <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, color: '#64748b' }}>Next SLA breach in</div>
        </div>
        <div style={{ height: 1, background: '#1e293b', margin: '12px 0' }} />
        <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', marginBottom: 10 }}>TOP ISSUES THIS WEEK</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <AnimatedBar pct={42} color="#f43f5e" label="Password Reset Errors" tickets="42" delay={200} inView={inView} />
          <AnimatedBar pct={28} color="#f59e0b" label="Billing Questions" tickets="28" delay={350} inView={inView} />
          <AnimatedBar pct={15} color="#4f46e5" label="Feature Requests" tickets="15" delay={500} inView={inView} />
        </div>
      </div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', lineHeight: 1.65, marginTop: 16 }}>
        Real-time dashboards. Churn risk and SLA breach predictions 24 hours in advance. AI-generated coaching notes for each agent.
      </p>
    </FeatureColumn>
  )
}

function VoiceColumn({ inView }: { inView: boolean }) {
  const transcript = "Agent: I can definitely help you with that. Let me pull up your account... Customer: Oh great, thanks! Agent: Your subscription renews on the 15th."
  return (
    <FeatureColumn inView={inView} delay={240} badge="FOR EVERYONE" title="Voice Intelligence & Compliance" sub="Every call analyzed. PII protected. Audit trail intact.">
      <div style={{ background: '#0f172a', borderRadius: 6, padding: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 014.27 12a19.79 19.79 0 01-3.07-8.67A2 2 0 013.18 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.91 8.1a16 16 0 006 6l1.27-.54a2 2 0 012.11.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
            </svg>
            <Waveform count={5} color="#4f46e5" height={32} />
          </div>
          <div style={{ width: '100%' }}>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', marginBottom: 6 }}>REAL-TIME TRANSCRIPTION</div>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#cbd5e1', lineHeight: 1.6, minHeight: 72 }}>
              <TypedText text={transcript} inView={inView} delay={300} speed={28} />
            </div>
          </div>
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { color: '#10b981', icon: '✓', label: 'Sentiment: Positive', delay: 1800 },
              { color: '#10b981', icon: '✓', label: 'PII Masking: Applied', delay: 2000 },
              { color: '#f59e0b', icon: '!', label: 'Regulatory Language Detected', delay: 2200 },
              { color: '#10b981', icon: '✓', label: 'GDPR Compliant', delay: 2400 },
            ].map(({ color, icon, label, delay }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: inView ? 1 : 0, transform: inView ? 'translateX(0)' : 'translateX(20px)', transition: `all 0.3s ease ${delay}ms` }}>
                <span style={{ color, fontWeight: 700, fontSize: 13 }}>{icon}</span>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94a3b8' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', lineHeight: 1.65, marginTop: 16 }}>
        Whisper STT transcription. Sentiment tracking. Real-time PII masking. Compliance flagging with full audit trail.
      </p>
    </FeatureColumn>
  )
}

// ── Deep Dive: Voice ───────────────────────────────────────────────────────
function DeepDiveVoice() {
  const { ref, inView } = useInView()
  return (
    <section ref={ref} style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-24px)', transition: 'all 0.5s ease' }}>
          <SectionLabel>VOICE INTELLIGENCE</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Voice calls meet AI clarity</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#475569', lineHeight: 1.7, marginBottom: 20 }}>
            Integrated Whisper STT for live transcription. Sentiment analysis tracked continuously throughout the call. Compliance flags surface instantly.
          </p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#64748b', lineHeight: 1.7 }}>
            No more sampling 5% of calls — every second of every call is analyzed, scored, and archived with a full audit trail. Quality scores guide coaching decisions.
          </p>
          <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {['Supervisors know call quality before the call ends', 'Compliance violations caught immediately', 'Coaching is data-driven, not subjective'].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <svg width={16} height={16} viewBox="0 0 16 16" fill="none" style={{ marginTop: 2, flexShrink: 0 }}>
                  <circle cx={8} cy={8} r={8} fill="#ede9fe" />
                  <path d="M5 8l2 2 4-4" stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#475569' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(24px)', transition: 'all 0.5s ease 0.2s' }}>
          <div style={{ background: '#0f172a', borderRadius: 12, padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(79,70,229,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(79,70,229,0.3)', flexShrink: 0 }}>
                <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 014.27 12a19.79 19.79 0 01-3.07-8.67A2 2 0 013.18 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.91 8.1a16 16 0 006 6l1.27-.54a2 2 0 012.11.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" /></svg>
              </div>
              <Waveform count={7} color="#4f46e5" height={36} />
            </div>
            <div>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: '#475569', letterSpacing: '0.08em', marginBottom: 10 }}>SENTIMENT ANALYSIS</div>
              {[{ label: 'Positive', pct: 78, color: '#10b981' }, { label: 'Negative', pct: 22, color: '#f43f5e' }].map(({ label, pct, color }) => (
                <div key={label} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94a3b8' }}>{label}</span>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color }}>{pct}%</span>
                  </div>
                  <div style={{ background: '#1e293b', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                    <div style={{ height: '100%', backgroundColor: color, borderRadius: 4, width: inView ? `${pct}%` : '0%', transition: 'width 0.8s cubic-bezier(0.34,1.56,0.64,1) 0.3s' }} />
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { color: '#10b981', icon: '✓', label: 'PII Masking: Applied' },
                { color: '#f59e0b', icon: '!', label: 'Regulatory Language: 3 mentions' },
                { color: '#4f46e5', icon: '★', label: 'Quality Score: 8.7/10' },
              ].map(({ color, icon, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.03)', borderRadius: 6, padding: '8px 12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <span style={{ color, fontWeight: 700 }}>{icon}</span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Deep Dive: Predictive ──────────────────────────────────────────────────
function DeepDivePredictive() {
  const { ref, inView } = useInView()
  return (
    <section ref={ref} style={{ backgroundColor: '#fff', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(24px)', transition: 'all 0.5s ease 0.2s', order: 2 }}>
          <SectionLabel>PREDICTIVE INTELLIGENCE</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Know problems before they happen</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#475569', lineHeight: 1.7, marginBottom: 16 }}>
            Built a custom analytics engine that scores churn risk 0–100, predicts SLA breaches up to 24 hours in advance, and surfaces recurring issue patterns automatically.
          </p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#64748b', lineHeight: 1.7 }}>
            Every prediction routes to a recommended action. Support becomes proactive.
          </p>
        </div>
        <div style={{ order: 1, opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-24px)', transition: 'all 0.5s ease' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { accent: '#f59e0b', title: 'CHURN RISK', content: <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}><CircularGauge value={58} color="#f59e0b" label="Risk Score" inView={inView} /><div><div style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, fontWeight: 700, color: '#0f172a' }}>High Risk</div><div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b' }}>5 customers at risk this week</div></div></div> },
              { accent: '#f43f5e', title: 'SLA STATUS', content: <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><div><div style={{ fontFamily: 'Inter, sans-serif', fontSize: 24, fontWeight: 700, color: '#f43f5e' }}>18h 42m</div><div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#64748b' }}>until next breach</div></div><span style={{ background: '#f43f5e', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 4, padding: '4px 10px', animation: 'blink 2s ease infinite' }}>3 WARNINGS</span></div> },
              { accent: '#4f46e5', title: 'TOP ISSUES', content: <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><AnimatedBar pct={42} color="#f43f5e" label="Password Reset" tickets="42" delay={200} inView={inView} /><AnimatedBar pct={28} color="#f59e0b" label="Billing Questions" tickets="28" delay={350} inView={inView} /><AnimatedBar pct={15} color="#4f46e5" label="Feature Requests" tickets="15" delay={500} inView={inView} /></div> },
            ].map(({ accent, title, content }) => (
              <div key={title} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderLeft: `3px solid ${accent}`, borderRadius: 8, padding: 20 }}>
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: accent, letterSpacing: '0.08em', marginBottom: 12 }}>{title}</div>
                {content}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Deep Dive: Channels ────────────────────────────────────────────────────
function DeepDiveChannels() {
  const { ref, inView } = useInView()
  return (
    <section ref={ref} style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56, opacity: inView ? 1 : 0, transition: 'opacity 0.4s ease' }}>
          <SectionLabel center>MULTI-CHANNEL</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>One platform for chat, email, phone</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#475569' }}>Unified view. No context switching. No data loss.</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginBottom: 32 }}>
          {[
            { icon: '💬', label: 'Chat', items: ['Customer: Hi, can you help?', 'Agent: Of course!', 'Customer: I need a refund'] },
            { icon: '✉️', label: 'Email', items: ['Password reset request', 'Account update', 'Support ticket #1024'] },
            { icon: '📞', label: 'Phone', items: ['Inbound: 14min 32s', 'Call resolved', 'Callback scheduled'] },
          ].map(({ icon, label, items }, ci) => (
            <Reveal key={label} delay={ci * 100}>
              <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                  <span style={{ fontSize: 20 }}>{icon}</span>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{label}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {items.map(item => (
                    <div key={item} style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b', background: '#f8fafc', borderRadius: 6, padding: '6px 12px', border: '1px solid #f1f5f9' }}>{item}</div>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <div style={{ background: '#0f172a', borderRadius: 10, padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(79,70,229,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(79,70,229,0.4)' }}>
                <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
              </div>
              <div>
                <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, color: '#f8fafc' }}>Unified Inbox</div>
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b' }}>All channels consolidated</div>
              </div>
            </div>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 28, fontWeight: 700, color: '#4f46e5' }}>247</div>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b' }}>interactions today</div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

// ── Deep Dive: Security ────────────────────────────────────────────────────
function DeepDiveSecurity() {
  const { ref, inView } = useInView()
  return (
    <section ref={ref} style={{ backgroundColor: '#fff', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 60, alignItems: 'center' }}>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)', transition: 'all 0.5s ease' }}>
          <SectionLabel>ENTERPRISE SECURITY</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Security-minded by design</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#475569', lineHeight: 1.7, marginBottom: 16 }}>
            Built PII detection and auto-masking into every pipeline — credit card numbers, SSNs, and account data are redacted in real time before storage.
          </p>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#64748b', lineHeight: 1.7 }}>
            Audit logging, role-based access control, and compliance-style reporting are part of the design. This is a prototype and has not been certified against any regulation.
          </p>
        </div>
        <div style={{ opacity: inView ? 1 : 0, transition: 'opacity 0.5s ease 0.2s' }}>
          <div style={{ background: '#f8fafc', borderRadius: 10, padding: 28, border: '1px solid #e2e8f0', position: 'relative' }}>
            <div style={{ position: 'absolute', top: 20, right: 20 }}>
              <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#4f46e5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <rect x={3} y={11} width={18} height={11} rx={2} ry={2} /><path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { label: 'Encryption by design', sub: 'Designed for encryption in transit and at rest', delay: 0 },
                { label: 'PII Auto-Masking', sub: 'CC: ****-****-****-1234', mono: true, delay: 100 },
                { label: 'Privacy-minded design', sub: 'Built with GDPR/CCPA principles in mind (not certified)', delay: 200 },
                { label: 'Audit Logs (Full Trail)', sub: 'Every access, every change, every view recorded', delay: 300 },
                { label: 'Role-Based Access Control', sub: 'Admins, supervisors, agents — different permissions', delay: 400 },
              ].map(({ label, sub, mono, delay }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-12px)', transition: `all 0.35s ease ${delay + 200}ms` }}>
                  <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <svg width={11} height={11} viewBox="0 0 11 11"><path d="M2 6l2.5 2.5L9 3" stroke="#10b981" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{label}</div>
                    <div style={{ fontFamily: mono ? "'JetBrains Mono', monospace" : 'Inter, sans-serif', fontSize: 12, color: mono ? '#d97706' : '#64748b', marginTop: 2 }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── System Architecture ────────────────────────────────────────────────────
function SystemArchitecture() {
  const { ref, inView } = useInView(0.1)
  const nodes = [
    { label: 'Customer', sub: 'End user interaction', color: '#64748b', bg: '#f8fafc' },
    { label: 'Voice · Chat · Email', sub: 'Multi-channel ingestion', color: '#4f46e5', bg: '#ede9fe' },
    { label: 'Whisper STT', sub: 'Real-time transcription', color: '#4f46e5', bg: '#1e293b', dark: true },
    { label: 'OpenAI', sub: 'LLM reasoning & drafts', color: '#10b981', bg: '#1e293b', dark: true },
    { label: 'Knowledge Base', sub: 'Indexed support articles', color: '#f59e0b', bg: '#1e293b', dark: true },
    { label: 'RAG Pipeline', sub: 'Vector search & retrieval', color: '#818cf8', bg: '#1e293b', dark: true },
    { label: 'Analytics Engine', sub: 'Scoring & prediction', color: '#f43f5e', bg: '#1e293b', dark: true },
    { label: 'Dashboard', sub: 'Agent & supervisor UI', color: '#10b981', bg: '#dcfce7' },
    { label: 'Supervisor Alerts', sub: 'Predictive notifications', color: '#f43f5e', bg: '#fff0f0' },
  ]

  return (
    <section id="architecture" ref={ref} style={{ backgroundColor: '#0f172a', padding: '100px 40px' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56, opacity: inView ? 1 : 0, transition: 'opacity 0.4s ease' }}>
          <SectionLabel center>TECHNICAL DESIGN</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#f8fafc', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>System Architecture</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#64748b' }}>End-to-end data flow from customer interaction to supervisor insight</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
          {nodes.map((node, i) => (
            <div key={node.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
              <div style={{
                background: node.bg,
                border: `1px solid ${node.dark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                borderRadius: 8,
                padding: '14px 28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                maxWidth: 480,
                opacity: inView ? 1 : 0,
                transform: inView ? 'none' : 'translateY(16px)',
                transition: `all 0.4s ease ${i * 80}ms`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: node.color, boxShadow: `0 0 8px ${node.color}88` }} />
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 600, color: node.dark ? '#f8fafc' : '#0f172a' }}>{node.label}</span>
                </div>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: node.dark ? '#64748b' : '#94a3b8' }}>{node.sub}</span>
              </div>
              {i < nodes.length - 1 && (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, margin: '4px 0',
                  opacity: inView ? 1 : 0, transition: `opacity 0.4s ease ${i * 80 + 200}ms`,
                }}>
                  <div style={{ width: 1, height: 12, background: 'rgba(79,70,229,0.4)' }} />
                  <svg width={10} height={6} viewBox="0 0 10 6"><path d="M0 0l5 6 5-6" fill="rgba(79,70,229,0.6)" /></svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Engineering Highlights ─────────────────────────────────────────────────
function EngineeringHighlights() {
  const highlights = [
    { icon: '🎙️', label: 'Real-time Voice Processing', color: '#4f46e5' },
    { icon: '🤖', label: 'AI Copilot', color: '#4f46e5' },
    { icon: '🔍', label: 'Knowledge Base Search', color: '#10b981' },
    { icon: '⚡', label: 'RAG Pipeline', color: '#f59e0b' },
    { icon: '🔐', label: 'Role Based Authentication', color: '#f43f5e' },
    { icon: '🔗', label: 'REST APIs', color: '#64748b' },
    { icon: '📊', label: 'Dashboard Analytics', color: '#4f46e5' },
    { icon: '📱', label: 'Responsive Design', color: '#10b981' },
    { icon: '🛡️', label: 'Enterprise Security', color: '#f43f5e' },
    { icon: '🚀', label: 'Performance Optimization', color: '#f59e0b' },
    { icon: '🎨', label: 'Framer Motion Animations', color: '#818cf8' },
    { icon: '🏗️', label: 'Production-style Architecture', color: '#10b981' },
  ]

  return (
    <section style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <SectionLabel center>WHAT WAS BUILT</SectionLabel>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Engineering Highlights</h2>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 16 }}>
          {highlights.map((h, i) => <HighlightCard key={h.label} {...h} delay={i * 50} />)}
        </div>
      </div>
    </section>
  )
}

function HighlightCard({ icon, label, color, delay }: { icon: string; label: string; color: string; delay: number }) {
  const { ref, inView } = useInView()
  const [hov, setHov] = useState(false)
  return (
    <div ref={ref} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      background: '#fff', border: `1px solid ${hov ? color + '60' : '#e2e8f0'}`, borderRadius: 8,
      padding: '20px 20px', display: 'flex', alignItems: 'center', gap: 12,
      opacity: inView ? 1 : 0, transform: inView ? (hov ? 'translateY(-3px)' : 'none') : 'translateY(12px)',
      boxShadow: hov ? `0 8px 20px ${color}18` : 'none',
      transition: `all 0.3s ease ${delay}ms`, cursor: 'default',
    }}>
      <span style={{ fontSize: 22 }}>{icon}</span>
      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, fontWeight: 500, color: '#0f172a', lineHeight: 1.3 }}>{label}</span>
    </div>
  )
}

// ── Technology Stack ───────────────────────────────────────────────────────
function TechStack() {
  const stacks = [
    {
      category: 'Frontend', color: '#4f46e5',
      items: [
        { name: 'React', icon: '⚛️' }, { name: 'Next.js', icon: '▲' }, { name: 'TypeScript', icon: '𝚃𝚂' },
        { name: 'Tailwind CSS', icon: '🎨' }, { name: 'Framer Motion', icon: '✦' },
      ],
    },
    {
      category: 'Backend', color: '#10b981',
      items: [
        { name: 'Node.js', icon: '🟢' }, { name: 'Express', icon: '⚙️' }, { name: 'MongoDB', icon: '🍃' },
        { name: 'Redis', icon: '🔴' }, { name: 'JWT', icon: '🔑' },
      ],
    },
    {
      category: 'AI / ML', color: '#f59e0b',
      items: [
        { name: 'OpenAI', icon: '🤖' }, { name: 'Whisper', icon: '🎙️' }, { name: 'RAG', icon: '🔍' },
        { name: 'Vector DB', icon: '📦' },
      ],
    },
    {
      category: 'Deployment', color: '#f43f5e',
      items: [
        { name: 'Docker', icon: '🐳' }, { name: 'AWS', icon: '☁️' }, { name: 'GitHub', icon: '⚫' },
        { name: 'CI/CD', icon: '🔄' },
      ],
    },
  ]

  return (
    <section style={{ backgroundColor: '#fff', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <SectionLabel center>TECHNOLOGY</SectionLabel>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Technology Stack</h2>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 20 }}>
          {stacks.map((stack, si) => <TechCategory key={stack.category} stack={stack} delay={si * 80} />)}
        </div>
      </div>
    </section>
  )
}

function TechCategory({ stack, delay }: { stack: { category: string; color: string; items: { name: string; icon: string }[] }; delay: number }) {
  const { ref, inView } = useInView()
  return (
    <div ref={ref} style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)', transition: `all 0.4s ease ${delay}ms` }}>
      <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: stack.color, letterSpacing: '0.1em', marginBottom: 16, textTransform: 'uppercase' }}>{stack.category}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {stack.items.map((item, ii) => (
          <TechItem key={item.name} name={item.name} icon={item.icon} color={stack.color} delay={delay + ii * 60} inView={inView} />
        ))}
      </div>
    </div>
  )
}

function TechItem({ name, icon, color, delay, inView }: { name: string; icon: string; color: string; delay: number; inView: boolean }) {
  const [hov, setHov] = useState(false)
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      display: 'flex', alignItems: 'center', gap: 10,
      background: hov ? color + '08' : '#f8fafc',
      border: `1px solid ${hov ? color + '40' : '#e2e8f0'}`,
      borderRadius: 8, padding: '10px 14px', cursor: 'default',
      opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-8px)',
      transition: `all 0.3s ease ${delay}ms`,
    }}>
      <span style={{ fontSize: 16 }}>{icon}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, color: '#0f172a', fontWeight: 500 }}>{name}</span>
    </div>
  )
}

// ── Development Journey ────────────────────────────────────────────────────
function DevJourney() {
  const { ref, inView } = useInView(0.1)
  const steps = [
    { phase: '01', label: 'Research', sub: 'Industry analysis & requirements gathering', color: '#4f46e5' },
    { phase: '02', label: 'Wireframes', sub: 'Low-fidelity layout & user flow mapping', color: '#818cf8' },
    { phase: '03', label: 'UI Design', sub: 'Component system & design tokens', color: '#a5b4fc' },
    { phase: '04', label: 'Frontend', sub: 'React components, animations, state management', color: '#10b981' },
    { phase: '05', label: 'Backend', sub: 'REST APIs, authentication, database schema', color: '#34d399' },
    { phase: '06', label: 'AI Integration', sub: 'OpenAI, Whisper STT, RAG pipeline', color: '#f59e0b' },
    { phase: '07', label: 'Testing', sub: 'Unit tests, integration tests, performance', color: '#f97316' },
    { phase: '08', label: 'Deployment', sub: 'Docker, AWS, CI/CD pipeline', color: '#f43f5e' },
  ]

  return (
    <section id="development" ref={ref} style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56, opacity: inView ? 1 : 0, transition: 'opacity 0.4s ease' }}>
          <SectionLabel center>PROCESS</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Development Journey</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#64748b' }}>From research to production — a structured engineering process</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 16 }}>
          {steps.map((step, i) => (
            <div key={step.label} style={{
              background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 24,
              borderTop: `3px solid ${step.color}`,
              opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)',
              transition: `all 0.4s ease ${i * 70}ms`,
            }}>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: step.color, fontWeight: 600, marginBottom: 10 }}>{step.phase}</div>
              <div style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 20, color: '#0f172a', marginBottom: 8 }}>{step.label}</div>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>{step.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Engineering Challenges ─────────────────────────────────────────────────
function EngineeringChallenges() {
  const challenges = [
    { challenge: 'Handling real-time transcription', solution: 'Streaming AI processing with WebSocket-based pipeline and chunked audio buffers', accent: '#4f46e5' },
    { challenge: 'Maintaining UI performance', solution: 'Optimized rendering with React.memo, lazy loading, and virtualized lists', accent: '#10b981' },
    { challenge: 'Knowledge retrieval accuracy', solution: 'Vector search with AI context window — semantic similarity + BM25 hybrid ranking', accent: '#f59e0b' },
    { challenge: 'Enterprise UI at scale', solution: 'Component-driven architecture with a design token system and shared primitives', accent: '#f43f5e' },
  ]

  return (
    <section style={{ backgroundColor: '#fff', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <SectionLabel center>ENGINEERING</SectionLabel>
            <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>Engineering Challenges</h2>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#64748b' }}>Hard problems encountered and how they were solved</p>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 20 }}>
          {challenges.map((c, i) => (
            <Reveal key={c.challenge} delay={i * 80}>
              <ChallengeCard {...c} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function ChallengeCard({ challenge, solution, accent }: { challenge: string; solution: string; accent: string }) {
  const [hov, setHov] = useState(false)
  return (
    <div onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      background: '#f8fafc', border: `1px solid ${hov ? accent + '50' : '#e2e8f0'}`,
      borderRadius: 8, padding: 28,
      boxShadow: hov ? `0 8px 24px ${accent}14` : 'none',
      transition: 'all 0.25s ease',
    }}>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700, color: '#f43f5e', background: '#fff0f0', border: '1px solid #fecaca', borderRadius: 4, padding: '3px 10px', whiteSpace: 'nowrap' }}>CHALLENGE</span>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#0f172a', fontWeight: 500 }}>{challenge}</span>
      </div>
      <div style={{ height: 1, background: '#e2e8f0', marginBottom: 16 }} />
      <div style={{ display: 'flex', gap: 12 }}>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700, color: '#10b981', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 4, padding: '3px 10px', whiteSpace: 'nowrap' }}>SOLUTION</span>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#475569', lineHeight: 1.6 }}>{solution}</span>
      </div>
    </div>
  )
}

// ── Before/After ───────────────────────────────────────────────────────────
function BeforeAfter() {
  const { ref, inView } = useInView()
  const [hovLeft, setHovLeft] = useState(false)
  const [hovRight, setHovRight] = useState(false)
  const befores = [
    { metric: 'Slow manual replies', sub: 'Agents writing replies from scratch' },
    { metric: '5% call quality sample', sub: 'Missing 95% of quality issues' },
    { metric: 'SLA breaches discovered late', sub: 'Reactive, not proactive' },
    { metric: '4+ tools required', sub: 'No unified view of customer' },
    { metric: 'Manual compliance review', sub: 'Inconsistent, risky' },
  ]
  const afters = [
    { metric: 'Faster replies', sub: 'AI copilot drafting replies' },
    { metric: '100% call analysis', sub: 'Every call scored and reviewed' },
    { metric: 'Alerts 24h before breach', sub: 'Proactive, not reactive' },
    { metric: 'Single unified platform', sub: 'Full customer context instantly' },
    { metric: 'Automated compliance flags', sub: 'Flagged for human review' },
  ]

  return (
    <section ref={ref} style={{ backgroundColor: '#0f172a', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 56, opacity: inView ? 1 : 0, transition: 'opacity 0.4s ease' }}>
          <SectionLabel center>IMPACT</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#f8fafc', margin: '12px 0 16px', letterSpacing: '-0.01em' }}>The support transformation</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#64748b' }}>What this platform changes in a real support operation</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, position: 'relative' }}>
          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: '#1e293b' }} />
          <div onMouseEnter={() => setHovLeft(true)} onMouseLeave={() => setHovLeft(false)} style={{ padding: '0 40px 0 0', opacity: hovRight ? 0.4 : 1, transition: 'opacity 0.2s ease' }}>
            <h3 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 24, color: '#64748b', marginBottom: 28 }}>Without Compass</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {befores.map(({ metric, sub }, i) => (
                <div key={metric} style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(-20px)', transition: `all 0.4s ease ${i * 80}ms`, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#f43f5e', marginTop: 7, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, fontWeight: 600, color: '#f8fafc' }}>{metric}</div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#475569' }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div onMouseEnter={() => setHovRight(true)} onMouseLeave={() => setHovRight(false)} style={{ padding: '0 0 0 40px', opacity: hovLeft ? 0.4 : 1, transition: 'opacity 0.2s ease' }}>
            <h3 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 24, color: '#10b981', marginBottom: 28 }}>With Compass</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {afters.map(({ metric, sub }, i) => (
                <div key={metric} style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateX(20px)', transition: `all 0.4s ease ${i * 80}ms`, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', marginTop: 7, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, fontWeight: 600, color: '#f8fafc' }}>{metric}</div>
                    <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#64748b' }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Final CTA ──────────────────────────────────────────────────────────────
function FinalCTA() {
  return (
    <section style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)', padding: '100px 40px', textAlign: 'center' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <Reveal>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 24 }}>
            <svg width={22} height={22} viewBox="0 0 28 28" fill="none">
              <circle cx={14} cy={14} r={13} stroke="#818cf8" strokeWidth={1.5} />
              <circle cx={14} cy={14} r={3} fill="#818cf8" />
              <line x1={14} y1={2} x2={14} y2={8} stroke="#818cf8" strokeWidth={2} strokeLinecap="round" />
              <line x1={14} y1={5} x2={17} y2={14} stroke="#818cf8" strokeWidth={1.5} strokeLinecap="round" />
            </svg>
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#818cf8', letterSpacing: '0.1em' }}>OPEN TO WORK</span>
          </div>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 44, color: '#f8fafc', margin: '0 0 20px', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            Let's Build Something Together
          </h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, color: '#94a3b8', margin: '0 0 36px' }}>
            Interested in an AI platform, dashboard, SaaS product, or automation? I'd love to help bring your idea to life.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <PrimaryBtn large href="#contact">Contact Me</PrimaryBtn>
            <SecondaryBtn dark href={PORTFOLIO_WORK_URL}>View More Projects</SecondaryBtn>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

// ── Contact ────────────────────────────────────────────────────────────────
function ContactSection() {
  const { ref, inView } = useInView(0.1)
  const [form, setForm] = useState({ name: '', email: '', company: '', project: '', budget: '' })
  const [sent, setSent] = useState(false)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
  }

  const inputStyle = {
    width: '100%', padding: '12px 16px', borderRadius: 6, border: '1px solid #e2e8f0',
    background: '#f8fafc', fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#0f172a',
    outline: 'none', boxSizing: 'border-box' as const,
    transition: 'border-color 0.15s ease',
  }

  return (
    <section id="contact" ref={ref} style={{ backgroundColor: '#f8fafc', padding: '100px 40px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 80, alignItems: 'start' }}>
        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)', transition: 'all 0.5s ease' }}>
          <SectionLabel>GET IN TOUCH</SectionLabel>
          <h2 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 40, color: '#0f172a', margin: '12px 0 20px', letterSpacing: '-0.01em' }}>Have a Project in Mind?</h2>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: '#475569', lineHeight: 1.7, marginBottom: 36 }}>
            I'm available for freelance projects, AI applications, SaaS products, enterprise dashboards, and full-stack development.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {[
              { icon: '💼', label: 'Freelance Projects' },
              { icon: '🤖', label: 'AI Applications & Integrations' },
              { icon: '📊', label: 'Enterprise Dashboards' },
              { icon: '🚀', label: 'Full-Stack SaaS Products' },
            ].map(({ icon, label }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 20 }}>{icon}</span>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, color: '#475569' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ opacity: inView ? 1 : 0, transform: inView ? 'none' : 'translateY(20px)', transition: 'all 0.5s ease 0.15s' }}>
          {sent ? (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 40, textAlign: 'center' }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>✓</div>
              <h3 style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 28, color: '#0f172a', marginBottom: 8 }}>Thanks, but this form is a demo</h3>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15, color: '#64748b' }}>Nothing was sent or stored. To get in touch, please use the contact section of the portfolio.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>NAME</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required aria-label="Name" placeholder="Aditya Rai" style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#4f46e5')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
                </div>
                <div>
                  <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>EMAIL</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required aria-label="Email" placeholder="hello@example.com" style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#4f46e5')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
                </div>
              </div>
              <div>
                <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>COMPANY</label>
                <input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} aria-label="Company" placeholder="Acme Inc." style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#4f46e5')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
              </div>
              <div>
                <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>PROJECT DESCRIPTION</label>
                <textarea value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))} required aria-label="Project description" placeholder="Tell me about your project..." rows={4}
                  style={{ ...inputStyle, resize: 'vertical' as const }}
                  onFocus={e => (e.target.style.borderColor = '#4f46e5')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
              </div>
              <div>
                <label style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#64748b', letterSpacing: '0.06em', display: 'block', marginBottom: 6 }}>BUDGET (OPTIONAL)</label>
                <input value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} aria-label="Budget (optional)" placeholder="$5,000 – $15,000" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#4f46e5')} onBlur={e => (e.target.style.borderColor = '#e2e8f0')} />
              </div>
              <SubmitBtn>Let's Talk</SubmitBtn>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

function SubmitBtn({ children }: { children: ReactNode }) {
  const [hov, setHov] = useState(false)
  return (
    <button type="submit" onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={{
      padding: '15px 32px', borderRadius: 6, fontSize: 15, fontWeight: 600,
      fontFamily: 'Inter, sans-serif', cursor: 'pointer', border: 'none',
      backgroundColor: hov ? '#4f46e5' : '#0f172a', color: '#fff',
      transform: hov ? 'translateY(-2px)' : 'none',
      boxShadow: hov ? '0 12px 24px rgba(79,70,229,0.35)' : 'none',
      transition: 'all 0.2s ease', width: '100%',
    }}>{children}</button>
  )
}

// ── Footer ─────────────────────────────────────────────────────────────────
function Footer() {
  return (
    <footer style={{ backgroundColor: '#0f172a', borderTop: '1px solid #1e293b', padding: '56px 40px 32px' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 40, marginBottom: 48 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <svg width={22} height={22} viewBox="0 0 28 28" fill="none">
                <circle cx={14} cy={14} r={13} stroke="#4f46e5" strokeWidth={2} />
                <circle cx={14} cy={14} r={3} fill="#4f46e5" />
                <line x1={14} y1={2} x2={14} y2={8} stroke="#4f46e5" strokeWidth={2} strokeLinecap="round" />
                <line x1={14} y1={5} x2={17} y2={14} stroke="#4f46e5" strokeWidth={1.5} strokeLinecap="round" />
              </svg>
              <span style={{ fontFamily: "'DM Serif Display', Georgia, serif", fontSize: 18, color: '#f8fafc' }}>Compass</span>
            </div>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', lineHeight: 1.6, maxWidth: 280, marginBottom: 20 }}>
              A hackathon project by Aditya Rai, demonstrating AI platform engineering. Prototype with sample data; no real customers or metrics.
            </p>
          </div>

          <div>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#f8fafc', letterSpacing: '0.06em', marginBottom: 16 }}>ON THIS PAGE</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[{ label: 'About', href: '#about' }, { label: 'Compass Project', href: '#overview' }].map(({ label: link, href }) => (
                <a key={link} href={href} className="footer-link" style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', textDecoration: 'none', transition: 'color 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#818cf8')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}>
                  {link}
                </a>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, fontWeight: 600, color: '#f8fafc', letterSpacing: '0.06em', marginBottom: 16 }}>MORE</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[{ label: 'Other Projects', href: PORTFOLIO_WORK_URL }, { label: 'Hire Me', href: '#contact' }, { label: 'Back to portfolio', href: PORTFOLIO_URL }].map(({ label: link, href }) => (
                <a key={link} href={href} className="footer-link" style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#94a3b8', textDecoration: 'none', transition: 'color 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#818cf8')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}>
                  {link}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #1e293b', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#94a3b8' }}>Designed and Developed by Aditya Rai · Hackathon project</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#94a3b8' }}>Compass · Navigating Support</span>
        </div>
      </div>
    </footer>
  )
}

// ── App ────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <div style={{ fontFamily: 'Inter, sans-serif', backgroundColor: '#f8fafc' }}>
      <Nav />
      <HeroSection />
      <AboutProject />
      <ProblemSection />
      <SolutionSection />
      <DeepDiveVoice />
      <DeepDivePredictive />
      <DeepDiveChannels />
      <DeepDiveSecurity />
      <SystemArchitecture />
      <EngineeringHighlights />
      <TechStack />
      <DevJourney />
      <EngineeringChallenges />
      <BeforeAfter />
      <FinalCTA />
      <ContactSection />
      <Footer />
    </div>
  )
}

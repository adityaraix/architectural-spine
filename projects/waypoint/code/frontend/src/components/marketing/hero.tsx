import Link from 'next/link';
import { HeroVisual } from './hero-visual';
import { CONTAINER } from './shared';

const delay = (ms: number) => ({ ['--mk-delay' as string]: `${ms}ms` });

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div aria-hidden="true" className="dot-field pointer-events-none absolute inset-0 opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      <div className={`${CONTAINER} relative grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-20`}>
        <div className="lg:col-span-5">
          <p className="mk-enter eyebrow flex items-center gap-2" style={delay(0)}>
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
            <span className="font-display text-[15px] font-bold tracking-wide text-fg">WAYPOINT</span>
            <span aria-hidden="true">/</span>
            <span>Your personal learning and creation system</span>
          </p>
          <h1 id="hero-title" className="mk-enter mt-6 text-[2.6rem] font-semibold leading-[1.04] tracking-tight text-fg sm:text-6xl lg:text-[3.6rem] xl:text-[4.1rem]" style={delay(90)}>
            Learn with direction.
            <br />
            <span className="text-muted-fg">Build with purpose</span>
            <span className="text-signal">.</span>
          </h1>
          <p className="mk-enter mt-6 max-w-lg text-base leading-relaxed text-muted-fg sm:text-lg" style={delay(190)}>
            Bring your learning, knowledge, ideas and projects together in one place. Discover what to learn next, practise consistently and turn what you know into something real.
          </p>
          <div className="mk-enter mt-8 flex flex-col gap-3 sm:flex-row" style={delay(290)}>
            <Link href="/signup" className="inline-flex items-center justify-center rounded-md bg-accent px-6 py-3 text-sm font-medium text-accent-fg transition hover:opacity-85 active:scale-[0.985]">
              Start your journey
            </Link>
            <a href="#how-it-works" className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-6 py-3 text-sm font-medium text-fg transition hover:border-fg/40">
              Explore how it works
            </a>
          </div>
          <p className="mk-enter mt-5 text-caption text-muted-fg" style={delay(360)}>
            One account, one learner. AI is optional.
          </p>
        </div>

        <div className="mk-enter lg:col-span-7" style={delay(240)}>
          <div className="rounded-lg border border-border bg-bg/70 p-3 sm:p-5">
            <HeroVisual />
          </div>
        </div>
      </div>

      <div className="relative hidden justify-center pb-8 lg:flex">
        <a href="#features" aria-label="Scroll to what is inside Waypoint" className="group flex flex-col items-center gap-2 rounded-md p-2 font-mono text-micro uppercase tracking-[0.14em] text-muted-fg transition-colors hover:text-fg">
          Scroll
          <span aria-hidden="true" className="flex h-8 w-5 justify-center rounded-full border border-current pt-1.5">
            <span className="mk-scroll-dot block h-1.5 w-1 rounded-full bg-current" />
          </span>
        </a>
      </div>
    </section>
  );
}

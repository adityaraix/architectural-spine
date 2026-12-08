import { AiSection } from './ai-section';
import { Capabilities } from './capabilities';
import { Faq } from './faq';
import { SiteFooter } from './footer';
import { Hero } from './hero';
import { ClosingCta, HowItWorks, Journey } from './journey';
import { ProgressSection } from './progress-section';
import { SiteNav } from './site-nav';
import './marketing.css';

export function LandingPage() {
  return (
    <div className="mk-landing min-h-dvh bg-bg text-fg">
      <a href="#main" className="sr-only z-50 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <SiteNav />
      <main id="main">
        <Hero />
        <Capabilities />
        <HowItWorks />
        <Journey />
        <AiSection />
        <ProgressSection />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </div>
  );
}

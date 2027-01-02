import { Footer, TryIt } from '@/components/closing';
import { Faq } from '@/components/faq';
import { Features } from '@/components/features';
import { Hero } from '@/components/hero';
import { HowItWorks } from '@/components/how-it-works';
import { Install } from '@/components/install';
import { Nav } from '@/components/nav';
import { Privacy } from '@/components/privacy';
import { Problem } from '@/components/problem';
import { ToastProvider } from '@/components/toast';
import { SimProvider } from '@/lib/sim';

export default function Page() {
  return (
    <ToastProvider>
      <SimProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Nav />
        <main id="main">
          <Hero />
          <HowItWorks />
          <Features />
          <Problem />
          <Privacy />
          <Faq />
          <TryIt />
          <Install />
        </main>
        <Footer />
      </SimProvider>
    </ToastProvider>
  );
}

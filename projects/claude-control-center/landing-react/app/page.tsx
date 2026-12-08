import { Closing } from '@/components/closing';
import { Demo } from '@/components/demo';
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
        <Nav />
        <main>
          <Hero />
          <Problem />
          <HowItWorks />
          <Features />
          <Demo />
          <Privacy />
          <Install />
          <Faq />
        </main>
        <Closing />
      </SimProvider>
    </ToastProvider>
  );
}

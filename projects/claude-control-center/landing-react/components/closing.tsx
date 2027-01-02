import { PORTFOLIO_URL, VERSION } from '@/lib/links';
import { Demo } from './demo';
import { CopyRequestButton, PortfolioContactButton } from './link-buttons';

export function TryIt() {
  return (
    <section className="sec" id="try" aria-labelledby="try-title">
      <div className="wrap">
        <div className="sec-head">
          <span className="eyebrow">Try it</span>
          <h2 id="try-title">Play with the simulation, or ask for a copy.</h2>
          <div className="btns">
            <CopyRequestButton />
            <PortfolioContactButton />
          </div>
        </div>
      </div>
      <Demo />
    </section>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-row">
        <span>claude-control-center {VERSION} · Personal tool by Aditya Rai</span>
        <a href={PORTFOLIO_URL}>Back to portfolio</a>
      </div>
    </footer>
  );
}

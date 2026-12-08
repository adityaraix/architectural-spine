import { VERSION } from '@/lib/links';
import { DownloadButton, GitHubButton } from './link-buttons';

export function Closing() {
  return (
    <>
      <section className="cta grid-bg" aria-labelledby="cta-title">
        <div className="wrap cta-row">
          <h2 id="cta-title">Let Claude keep working while you are away.</h2>
          <div className="btns">
            <DownloadButton />
            <GitHubButton />
          </div>
        </div>
      </section>
      <footer className="foot">
        <div className="wrap foot-row">
          <span>claude-control-center {VERSION} · Personal tool</span>
          <span>Everything interactive on this page is a simulation. Names and commands are examples.</span>
        </div>
      </footer>
    </>
  );
}

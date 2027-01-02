import { CONTACT_EMAIL, PORTFOLIO_CONTACT_URL } from '@/lib/links';

const MAIL = `mailto:${CONTACT_EMAIL}?subject=Claude%20Control%20Center`;

/** There is no public download, so the main button asks for a copy. */
export function CopyRequestButton() {
  return (
    <a className="btn primary" href={MAIL}>
      Ask me for a copy
    </a>
  );
}

export function PortfolioContactButton() {
  return (
    <a className="btn" href={PORTFOLIO_CONTACT_URL}>
      Use the portfolio contact section
    </a>
  );
}

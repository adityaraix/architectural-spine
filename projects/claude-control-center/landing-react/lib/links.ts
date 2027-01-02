// "Back to portfolio" target. Set NEXT_PUBLIC_PORTFOLIO_URL at build time.
// TODO(Aditya): set final domain (e.g. https://your-domain.com/). '/' works while served from the same origin.
export const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL || '/';
export const PORTFOLIO_CONTACT_URL = `${PORTFOLIO_URL.replace(/\/$/, '')}/#contact`;
export const CONTACT_EMAIL = 'adityarai.rai21@gmail.com';

export const VERSION = '0.1.0';
export const TARBALL = `claude-control-center-${VERSION}.tgz`;

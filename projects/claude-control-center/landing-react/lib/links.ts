// Fill these in when the repository and a downloadable release are public.
// While they are empty, the GitHub button is hidden and the download button points to the in-page demo.
export const DOWNLOAD_URL = '';
export const REPO_URL = '';

// "Back to portfolio" target. Set NEXT_PUBLIC_PORTFOLIO_URL at build time.
// TODO(Aditya): set final domain (e.g. https://your-domain.com/). '/' works while served from the same origin.
export const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL || '/';

export const VERSION = '0.1.0';
export const TARBALL = `claude-control-center-${VERSION}.tgz`;

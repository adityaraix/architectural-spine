// Where the "Back to portfolio" links go.
// TODO(Aditya): set final domain (e.g. VITE_PORTFOLIO_URL=https://your-domain.com/). '/' works while served from the same origin.
export const PORTFOLIO_URL: string = import.meta.env.VITE_PORTFOLIO_URL || '/'
export const PORTFOLIO_WORK_URL = `${PORTFOLIO_URL.replace(/\/$/, '')}/#work`
export const PORTFOLIO_CONTACT_URL = `${PORTFOLIO_URL.replace(/\/$/, '')}/#contact`
export const CONTACT_EMAIL = 'adityarai.rai21@gmail.com'

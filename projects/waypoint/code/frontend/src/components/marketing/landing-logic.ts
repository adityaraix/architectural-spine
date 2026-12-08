/** The cookie that marks a signed-in owner. Mirrors the backend default; override with SESSION_COOKIE_NAME. */
export const DEFAULT_SESSION_COOKIE = 'learnstuff_session';

export function sessionCookieName(env: Record<string, string | undefined> = process.env): string {
  return env.SESSION_COOKIE_NAME || DEFAULT_SESSION_COOKIE;
}

/**
 * Decide what `/` does. A present, non-empty session cookie sends the visitor to the app.
 * A stale cookie is fine: the app's auth guard returns them to /login.
 */
export function landingDestination(cookieValue: string | undefined | null): 'app' | 'landing' {
  return cookieValue && cookieValue.trim() !== '' ? 'app' : 'landing';
}

export const SITE_DESCRIPTION =
  'Waypoint brings your learning, notes, practice and projects into one place, so you can see what to learn next and turn what you know into something real.';

export const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#journey', label: 'Your learning journey' },
  { href: '#faq', label: 'FAQ' },
] as const;

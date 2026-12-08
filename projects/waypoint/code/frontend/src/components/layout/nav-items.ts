/**
 * Four places to go, each with a few pages inside it:
 *   Home   what should I do next, and how is it going
 *   Learn  topics, notes, resources, goals and the inbox
 *   Create projects and the tools for practising
 *   Ask    the AI companion (also available beside any page)
 * The sidebar and the phone's bottom bar show the groups; a tab strip at the top of a page moves between
 * the pages of its group. Search, Capture and Settings are global actions, not destinations. Every URL is
 * unchanged, so bookmarks and the g-then-letter shortcuts keep working.
 */
export type NavIcon = 'today' | 'learn' | 'create' | 'notes' | 'ask';

export interface NavPage {
  href: string;
  label: string;
}

export interface NavGroup {
  key: string;
  label: string;
  icon: NavIcon;
  /** Where the group's link goes (its first page). */
  href: string;
  pages: NavPage[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'today',
    label: 'Home',
    icon: 'today',
    href: '/today',
    pages: [
      { href: '/today', label: 'Today' },
      { href: '/week', label: 'This week' },
      { href: '/history', label: 'History' },
      { href: '/reflect', label: 'Reflect' },
    ],
  },
  {
    key: 'learn',
    label: 'Learn',
    icon: 'learn',
    href: '/map',
    pages: [
      { href: '/map', label: 'Topics' },
      { href: '/notes', label: 'Notes' },
      { href: '/resources', label: 'Resources' },
      { href: '/goals', label: 'Goals' },
      { href: '/inbox', label: 'Inbox' },
    ],
  },
  {
    key: 'create',
    label: 'Create',
    icon: 'create',
    href: '/projects',
    pages: [
      { href: '/projects', label: 'Projects' },
      { href: '/tools', label: 'Tools' },
    ],
  },
  { key: 'ask', label: 'Ask', icon: 'ask', href: '/ask', pages: [{ href: '/ask', label: 'Ask' }] },
];

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The group a path belongs to, or undefined for pages like Settings. */
export function groupFor(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((g) => g.pages.some((p) => matches(pathname, p.href)));
}

export const isPageActive = matches;

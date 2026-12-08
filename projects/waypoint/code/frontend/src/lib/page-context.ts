/**
 * Which page the person is on, in the terms the notes panel needs: a short
 * name for the page, a stable key to file notes under (the same keys the
 * server accepts as a note's origin), and, for a page about one thing, that
 * thing's id so its title can be looked up.
 */
export interface PageContext {
  /** `page:today`, `page:concept`, ... Matches the server's `page:*` origin. */
  originType: string;
  /** The topic, goal or project this page is about, if it is about one thing. */
  originId: string | null;
  /** What the person sees: "Today", "This topic". */
  label: string;
  /** For pages about one thing, which kind of thing, so the panel can look up its name. */
  entity: 'concept' | 'goal' | 'project' | null;
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

const STATIC: Array<[prefix: string, originType: string, label: string]> = [
  ['/today', 'page:today', 'Today'],
  ['/week', 'page:week', 'This week'],
  ['/history', 'page:history', 'History'],
  ['/reflect', 'page:reflect', 'Reflect'],
  ['/map', 'page:map', 'Map'],
  ['/goals', 'page:goals', 'Goals'],
  ['/projects', 'page:projects', 'Projects'],
  ['/resources', 'page:resources', 'Resources'],
  ['/notes', 'page:notes', 'Notes'],
  ['/inbox', 'page:inbox', 'Inbox'],
  ['/ask', 'page:ask', 'Ask'],
  ['/tools', 'page:tools', 'Tools'],
  ['/settings', 'page:settings', 'Settings'],
];

const ENTITY_PAGES: Array<{ re: RegExp; originType: string; label: string; entity: PageContext['entity'] }> = [
  { re: new RegExp(`^/map/(${UUID})$`, 'i'), originType: 'page:concept', label: 'This topic', entity: 'concept' },
  { re: new RegExp(`^/goals/(${UUID})$`, 'i'), originType: 'page:goal', label: 'This goal', entity: 'goal' },
  { re: new RegExp(`^/projects/(${UUID})$`, 'i'), originType: 'page:project', label: 'This project', entity: 'project' },
];

export function pageContextFor(pathname: string): PageContext {
  for (const page of ENTITY_PAGES) {
    const match = page.re.exec(pathname);
    if (match) return { originType: page.originType, originId: match[1].toLowerCase(), label: page.label, entity: page.entity };
  }
  for (const [prefix, originType, label] of STATIC) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return { originType, originId: null, label, entity: null };
  }
  return { originType: 'page:app', originId: null, label: 'This page', entity: null };
}

/** The first non-empty line of a note, as its title in a list. */
export function noteHeadline(note: { title: string; bodyMd: string }): string {
  if (note.title.trim()) return note.title.trim();
  const lines = note.bodyMd.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).filter(Boolean);
  // A note written beside a topic starts with a link to it. That is where it belongs, not what it says, so the first
  // line of real text is the headline; the link is only used when it is all there is.
  const line = lines.find((l) => !/^\[\[[^\]]+\]\]$/.test(l)) ?? lines[0];
  return line ? (line.length > 60 ? `${line.slice(0, 59)}…` : line) : 'Untitled note';
}

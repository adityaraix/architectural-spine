import type { InboxItem } from '@/types/api';

const SKIPPED_KEY = 'waypoint.inbox.skipped';

/** A readable default name: the first line with links removed, cut at a word boundary. Falls back to the link's host. */
export function suggestName(body: string): string {
  const line = (body.split('\n').find((l) => l.trim()) ?? '').trim();
  const withoutLinks = line.replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
  if (!withoutLinks) {
    const url = /https?:\/\/[^\s]+/i.exec(body)?.[0];
    try {
      return url ? new URL(url).hostname.replace(/^www\./, '') : '';
    } catch {
      return '';
    }
  }
  if (withoutLinks.length <= 80) return withoutLinks;
  const cut = withoutLinks.slice(0, 80);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), 40)).trim();
}

/** Oldest first, with skipped items moved behind everything else (in the order they were skipped). */
export function orderQueue<T extends Pick<InboxItem, 'id'>>(items: T[], skipped: string[]): T[] {
  const rest = items.filter((i) => !skipped.includes(i.id));
  const later = skipped.map((id) => items.find((i) => i.id === id)).filter((i): i is T => !!i);
  return [...rest, ...later];
}

/** Is this capture long enough to be worth clamping behind "Show more"? */
export function isLongCapture(body: string): boolean {
  return body.length > 320 || body.split('\n').length > 6;
}

export function loadSkipped(): string[] {
  try {
    const raw = window.localStorage.getItem(SKIPPED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSkipped(ids: string[]): void {
  try {
    window.localStorage.setItem(SKIPPED_KEY, JSON.stringify(ids));
  } catch {
    /* Storage can be blocked; skipping then lasts until the page is reloaded, which is fine. */
  }
}

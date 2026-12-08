import type { ConceptFacts } from '@/types/api';

const DAY = 86_400_000;

/** "today", "yesterday", "3 days ago", "2 weeks ago", "5 months ago". */
export function daysAgoLabel(iso: string, now: Date = new Date()): string {
  const days = Math.floor((startOfDay(now) - startOfDay(new Date(iso))) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

const PAST: Record<string, string> = {
  learn: 'Learned',
  review: 'Reviewed',
  practice: 'Practised',
  explore: 'Explored',
  create: 'Created',
  analyze: 'Analysed',
  experiment: 'Experimented',
  apply: 'Applied',
};
/** Shown even at zero, so the gaps (learned but never practised) are visible. */
const ALWAYS = ['learn', 'practice', 'create'];
const ORDER = ['learn', 'review', 'practice', 'explore', 'create', 'analyze', 'experiment', 'apply'];

export interface FactItem {
  label: string;
  value: string;
}

/**
 * What has been done with a topic, as plain facts: how many times, and when it
 * last happened. Deliberately not a score: the data cannot say how well
 * something is understood, only what was logged.
 */
export function factItems(facts: ConceptFacts, now: Date = new Date()): FactItem[] {
  const items: FactItem[] = [];
  for (const kind of ORDER) {
    const entry = facts.byKind[kind];
    if (!entry && !ALWAYS.includes(kind)) continue;
    const count = entry?.count ?? 0;
    items.push({ label: PAST[kind], value: count === 0 ? '0×' : `${count}×${entry?.lastAt ? ` · ${daysAgoLabel(entry.lastAt, now)}` : ''}` });
  }
  items.push({ label: 'Last activity', value: facts.lastAt ? daysAgoLabel(facts.lastAt, now) : 'none yet' });
  return items;
}

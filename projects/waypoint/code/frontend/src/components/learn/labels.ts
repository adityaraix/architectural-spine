import type { Goal, GoalStatus, ResourceKind, SessionKind } from '@/types/api';

/** Plain words for the kinds of resource; the stored values (url, youtube) are not for people. */
export const RESOURCE_KIND_LABEL: Record<ResourceKind, string> = {
  url: 'Web link',
  youtube: 'Video',
  article: 'Article',
  book: 'Book',
  course: 'Course',
  song: 'Song',
  artist: 'Artist',
  other: 'Other',
};

/** Nouns for what a logged session was, to sit in a badge. */
export const SESSION_KIND_LABEL: Record<SessionKind, string> = {
  learn: 'Learning',
  practice: 'Practice',
  explore: 'Exploring',
  create: 'Making',
  review: 'Review',
  analyze: 'Analysis',
  experiment: 'Experiment',
  apply: 'Applying',
};

export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = { active: 'Active', paused: 'Paused', archived: 'Archived' };

export const GOAL_STATUS_HINT: Record<GoalStatus, string> = {
  active: 'Today leans toward this goal.',
  paused: 'Kept, but Today ignores it for now.',
  archived: 'Done or dropped. Kept for reference.',
};

/** Active goals first; paused and archived are kept apart so they do not crowd the list. */
export function groupGoals(goals: Goal[]): { active: Goal[]; paused: Goal[]; archived: Goal[] } {
  return {
    active: goals.filter((g) => g.status === 'active'),
    paused: goals.filter((g) => g.status === 'paused'),
    archived: goals.filter((g) => g.status === 'archived'),
  };
}

/** Topics whose title contains every word typed, best (prefix) matches first. */
export function filterTopics<T extends { title: string }>(topics: T[], query: string, limit = 50): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = topics.filter((t) => {
    const title = t.title.toLowerCase();
    return words.every((w) => title.includes(w));
  });
  const first = words[0] ?? '';
  matches.sort((a, b) => Number(b.title.toLowerCase().startsWith(first)) - Number(a.title.toLowerCase().startsWith(first)));
  return matches.slice(0, limit);
}

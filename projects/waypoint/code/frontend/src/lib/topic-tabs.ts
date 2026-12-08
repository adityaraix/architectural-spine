/** The three areas of a topic: understand it, practise it, and see what surrounds it. */
export type TopicTab = 'learn' | 'practice' | 'knowledge';

export const TOPIC_TABS: TopicTab[] = ['learn', 'practice', 'knowledge'];

export const TOPIC_TAB_LABEL: Record<TopicTab, string> = { learn: 'Learn', practice: 'Practice', knowledge: 'Knowledge' };

/**
 * Which area a link points at. The topic page used to have seven tabs; every old address (`#story`, `#study`,
 * `#notes`, ...) still lands somewhere sensible, so bookmarks and the "Start learning" button on Today keep working.
 */
const ALIASES: Record<string, TopicTab> = {
  learn: 'learn',
  story: 'learn',
  overview: 'learn',
  study: 'learn',
  practice: 'practice',
  history: 'practice',
  knowledge: 'knowledge',
  notes: 'knowledge',
  map: 'knowledge',
};

export function tabFromHash(hash: string): TopicTab {
  return ALIASES[hash.replace(/^#/, '').toLowerCase()] ?? 'learn';
}

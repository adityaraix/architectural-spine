import type { TopicBrief } from '@/types/api';

/** The brief saved on a topic, or null if it is missing or not in the expected shape. Defensive: it comes from a free-form field. */
export function readBrief(metadata: unknown): TopicBrief | null {
  const raw = (metadata as { brief?: unknown } | null | undefined)?.brief as Partial<TopicBrief> | undefined;
  if (!raw || typeof raw !== 'object') return null;
  const { definition, keyFacts, whyItMatters, writtenBy, at } = raw;
  if (typeof definition !== 'string' || !definition.trim()) return null;
  if (!Array.isArray(keyFacts) || keyFacts.some((k) => typeof k !== 'string')) return null;
  if (typeof whyItMatters !== 'string') return null;
  return { definition, keyFacts: keyFacts.slice(0, 6), whyItMatters, writtenBy: typeof writtenBy === 'string' ? writtenBy : 'the AI', at: typeof at === 'string' ? at : '' };
}

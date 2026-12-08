import type { ContextItem, ContextKind } from '@/types/api';

export const KIND_LABEL: Record<ContextKind, string> = {
  priority: 'Priority',
  focus: 'Focus',
  avoid: 'Avoid',
  curious: 'Curious',
};

export const KIND_HELP: Record<ContextKind, string> = {
  priority: 'Something that matters most right now, with a date. Strongly boosted.',
  focus: 'A theme or project for the next couple of weeks. Boosted.',
  avoid: 'Hidden from suggestions for a while. Name a concept, or a kind of activity such as "review".',
  curious: 'Something you want to poke at. Widens the "interesting" suggestions.',
};

/** "expires in 3 days", "expires today", "expired". */
export function expiryLabel(item: Pick<ContextItem, 'expiresAt'>, now: Date = new Date()): string {
  if (!item.expiresAt) return '';
  const days = Math.ceil((new Date(item.expiresAt).getTime() - now.getTime()) / 86_400_000);
  if (days < 0) return 'expired';
  if (days === 0) return 'expires today';
  return days === 1 ? 'expires tomorrow' : `expires in ${days} days`;
}

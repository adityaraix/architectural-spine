import { packForDomain } from './index';

export const GENERIC_REFLECTION_PROMPTS = [
  'What felt easier this week than it did a month ago?',
  'What are you avoiding, and what is it costing you?',
  'What did you make, or what could you make next?',
  'What surprised you?',
  'What would you tell yourself at the start of this?',
  'What is one thing you want to understand better, and why does it matter to you?',
];

/** ISO-ish week number: changes on Mondays, so the prompts rotate weekly and stay stable within a week. */
export function weekNumber(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = Math.floor((date.getTime() - start) / 86_400_000);
  return Math.floor((day + new Date(start).getUTCDay() + 6) / 7);
}

/**
 * Three prompts for this week. A domain pack's own questions come first, then
 * the generic ones, rotated so a different set appears each week.
 */
export function reflectionPromptsFor(domainKey: string | null | undefined, now: Date = new Date()): string[] {
  const pack = packForDomain(domainKey);
  const pool = [...(pack?.reflectionPrompts ?? []), ...GENERIC_REFLECTION_PROMPTS];
  const week = weekNumber(now);
  const picked: string[] = [];
  for (let i = 0; picked.length < 3 && i < pool.length; i += 1) {
    const prompt = pool[(week * 3 + i) % pool.length];
    if (!picked.includes(prompt)) picked.push(prompt);
  }
  return picked;
}

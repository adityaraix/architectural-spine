import { z } from 'zod';
import { userContent, type AiTask } from '../task';

/**
 * A short, honest read of how the last week went, in words. The facts come from the person's own logs; the model
 * only phrases a judgement and may point at a kind of session to try. It never ranks or picks what is suggested:
 * the recommendation engine does that, and the person decides.
 */

export const COACH_INTENTS = ['for_you', 'learn', 'practice', 'explore', 'create', 'review'] as const;

export const coachSchema = z.object({
  headline: z.string().min(1).max(140),
  observations: z.array(z.string().min(1).max(220)).min(1).max(3),
  suggestion: z.object({ text: z.string().min(1).max(220), intent: z.enum(COACH_INTENTS) }),
});
export type CoachInsight = z.infer<typeof coachSchema>;

export interface CoachFacts {
  space: string;
  goal: string | null;
  level: string | null;
  streak: number;
  thisWeek: { sessions: number; minutes: number; activeDays: number };
  lastWeek: { sessions: number; minutes: number; activeDays: number };
  byKind: Array<{ kind: string; minutes: number }>;
  hardTopics: string[];
  topTopics: string[];
  creationsThisWeek: number;
}

export interface CoachInput {
  facts: CoachFacts;
}

function describe(f: CoachFacts): string {
  return [
    `Space: ${userContent(f.space)}`,
    f.goal ? `Their goal: ${userContent(f.goal)}` : 'They have not set a goal.',
    f.level ? `Level: ${f.level}` : '',
    `Current streak: ${f.streak} days`,
    `Last 7 days: ${f.thisWeek.sessions} sessions, ${f.thisWeek.minutes} minutes, ${f.thisWeek.activeDays} active days`,
    `The 7 days before: ${f.lastWeek.sessions} sessions, ${f.lastWeek.minutes} minutes, ${f.lastWeek.activeDays} active days`,
    f.byKind.length ? `Time by kind of session: ${f.byKind.map((k) => `${k.kind} ${k.minutes} min`).join(', ')}` : 'No sessions logged this week.',
    f.topTopics.length ? `Topics worked on most: ${userContent(f.topTopics.join('; '))}` : '',
    f.hardTopics.length ? `Topics that felt hard: ${userContent(f.hardTopics.join('; '))}` : '',
    `Things created this week: ${f.creationsThisWeek}`,
  ]
    .filter(Boolean)
    .join('\n');
}

const pct = (a: number, b: number) => (b === 0 ? null : Math.round(((a - b) / b) * 100));

export const coachTask: AiTask<CoachInput, CoachInsight> = {
  name: 'coach_insight',
  version: 1,
  maxOutputTokens: 700,
  system: [
    "You are a calm, honest learning coach inside a personal learning app. You are given facts from the learner's own log. Write a short judgement of how the last week went.",
    '- headline: one plain sentence (under 140 characters) that sums up the week. No praise inflation, no scolding.',
    '- observations: one to three short sentences, each about something the facts actually show (consistency, balance between learning and doing, topics that felt hard, a change from the week before).',
    '- suggestion: one concrete next step, and the kind of session that fits it: for_you, learn, practice, explore, create or review. If they have mostly read or learned, lean toward practice or create; if they have mostly practised on one thing, suggest exploring or reviewing.',
    'Use only the facts given. Never invent sessions, topics, numbers or feelings. If there is very little data, say so and suggest one small first step. Do not diagnose or give medical or financial advice.',
  ].join('\n'),
  buildPrompt: ({ facts }) => `Facts about the last week:\n${describe(facts)}`,
  schema: coachSchema,
  mock: ({ facts }): CoachInsight => {
    const { thisWeek, lastWeek, byKind, hardTopics } = facts;
    if (thisWeek.sessions === 0) {
      return {
        headline: 'A quiet week, so this is an easy place to start.',
        observations: ['Nothing was logged in the last 7 days.'],
        suggestion: { text: 'Pick one short session today, even ten minutes, to get moving again.', intent: 'for_you' },
      };
    }
    const change = pct(thisWeek.minutes, lastWeek.minutes);
    const top = byKind[0];
    const doing = byKind.filter((k) => ['practice', 'create', 'apply', 'experiment'].includes(k.kind)).reduce((n, k) => n + k.minutes, 0);
    const observations = [
      `You were active on ${thisWeek.activeDays} of the last 7 days for ${thisWeek.minutes} minutes.`,
      change === null ? 'There is nothing from the week before to compare with yet.' : `That is ${Math.abs(change)}% ${change >= 0 ? 'more' : 'less'} time than the week before.`,
    ];
    if (hardTopics[0]) observations.push(`${hardTopics[0]} felt hard, which is worth a second look.`);
    return {
      headline: thisWeek.activeDays >= 4 ? 'A steady week: you kept showing up.' : 'A lighter week, with some good sessions in it.',
      observations: observations.slice(0, 3),
      suggestion:
        doing === 0
          ? { text: `Most of your time went on ${top?.kind ?? 'learning'}. Try putting one idea into practice.`, intent: 'practice' }
          : hardTopics[0]
            ? { text: `Go back over ${hardTopics[0]} with a short review before moving on.`, intent: 'review' }
            : { text: 'Keep the rhythm, and try something a little different today.', intent: 'explore' },
    };
  },
};

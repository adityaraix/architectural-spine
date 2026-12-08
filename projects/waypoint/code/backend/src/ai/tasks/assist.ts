import { z } from 'zod';
import { userContent, type AiTask } from '../task';

/**
 * "Assist" tasks affect only the text the user is looking at: the result is
 * shown and discarded unless they choose to use it. Nothing here writes to
 * the map. (High-impact tasks, which create or change several things, are
 * proposals and go through review instead.)
 */

export const MAX_NOTE_CHARS = 12_000;

export const clip = (text: string) => (text.length > MAX_NOTE_CHARS ? `${text.slice(0, MAX_NOTE_CHARS)}\n[...cut off for length]` : text);

const sentences = (text: string): string[] =>
  text
    .replace(/```[\s\S]*?```/g, ' ')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/^[#>*\-\s]+/, '').trim())
    .filter((s) => s.length > 8);

// ---------------------------------------------------------------- summary

export interface NoteInput {
  title: string;
  body: string;
}

export const summaryTask: AiTask<NoteInput, { text: string }> = {
  name: 'note_summary',
  version: 1,
  maxOutputTokens: 800,
  system:
    'Summarise the note as 3 to 6 short markdown bullet points that capture the ideas, in the author\'s own terms. Do not add facts that are not in the note. Put the bullets in the "text" field as one markdown string.',
  buildPrompt: (i) => `Title: ${i.title || 'Untitled'}\n${userContent(clip(i.body))}`,
  schema: z.object({ text: z.string().min(1).max(3000) }),
  mock: (i) => ({ text: sentences(i.body).slice(0, 4).map((s) => `- ${s}`).join('\n') || '- (The note is too short to summarise.)' }),
};

// ---------------------------------------------------------------- rewrite

export type RewriteStyle = 'clearer' | 'shorter' | 'expand';

const STYLE_INSTRUCTION: Record<RewriteStyle, string> = {
  clearer: 'Rewrite the note so it is clearer and better organised, keeping every idea and the author\'s voice.',
  shorter: 'Rewrite the note about half as long, keeping the important ideas and dropping repetition.',
  expand: 'Expand the note: explain the ideas more fully and add a brief example where it helps. Keep it consistent with what the author wrote.',
};

export const rewriteTask: AiTask<NoteInput & { style: RewriteStyle }, { text: string }> = {
  name: 'note_rewrite',
  version: 1,
  maxOutputTokens: 4000,
  system:
    'Rewrite a note as markdown. Preserve [[concept links]], code blocks and diagram blocks exactly as written. Put the whole rewritten note in the "text" field.',
  buildPrompt: (i) => `${STYLE_INSTRUCTION[i.style]}\n\nTitle: ${i.title || 'Untitled'}\n${userContent(clip(i.body))}`,
  schema: z.object({ text: z.string().min(1).max(30_000) }),
  mock: (i) => {
    const parts = sentences(i.body);
    if (i.style === 'shorter') return { text: parts.slice(0, Math.max(1, Math.ceil(parts.length / 2))).join(' ') || i.body };
    if (i.style === 'expand') return { text: `${i.body.trim()}\n\nIn other words: ${parts[0] ?? i.body.trim()}` };
    return { text: parts.join('\n\n') || i.body };
  },
};

// ---------------------------------------------------------------- questions

export const questionsTask: AiTask<NoteInput, { questions: Array<{ question: string; answer: string }> }> = {
  name: 'note_questions',
  version: 1,
  maxOutputTokens: 1500,
  system:
    'Write 3 to 8 self-test questions that check understanding of the note, each with a short answer drawn from the note. Prefer "why" and "how" over recall of trivia.',
  buildPrompt: (i) => `Title: ${i.title || 'Untitled'}\n${userContent(clip(i.body))}`,
  schema: z.object({
    questions: z.array(z.object({ question: z.string().min(1).max(300), answer: z.string().min(1).max(600) })).min(1).max(8),
  }),
  mock: (i) => {
    const parts = sentences(i.body).slice(0, 4);
    return {
      questions: (parts.length ? parts : ['This note has nothing to ask about yet.']).map((s) => ({
        question: `Can you explain: "${s.length > 90 ? `${s.slice(0, 90)}...` : s}"?`,
        answer: s,
      })),
    };
  },
};

// ---------------------------------------------------------------- reflection analysis

export const contextSuggestionSchema = z.object({
  kind: z.enum(['focus', 'avoid', 'curious']),
  text: z.string().min(1).max(200),
});

export const reflectionAnalysisSchema = z.object({
  summary: z.string().min(1).max(800),
  themes: z.array(z.string().min(1).max(120)).max(5),
  struggles: z.array(z.object({ about: z.string().max(120), note: z.string().max(300) })).max(4),
  nextExperiment: z.object({ title: z.string().min(1).max(160), why: z.string().max(300) }),
  suggestedContext: z.array(contextSuggestionSchema).max(3),
});

export type ReflectionAnalysis = z.infer<typeof reflectionAnalysisSchema>;

export interface ReflectionInput {
  reflection: { title: string; body: string };
  earlier: Array<{ title: string; body: string }>;
  snapshot: {
    sessionsLast14Days: number;
    minutesLast14Days: number;
    hardConcepts: string[];
    activeContext: string[];
    goals: string[];
  };
}

export const reflectionTask: AiTask<ReflectionInput, ReflectionAnalysis> = {
  name: 'reflection_analysis',
  version: 1,
  maxOutputTokens: 1500,
  system: [
    "Read a learner's reflection alongside a short factual snapshot of what they have been doing, and respond like a thoughtful coach.",
    '- summary: two or three sentences reflecting back what they said, in plain words. Do not praise or grade.',
    '- themes: up to 5 short phrases for what keeps coming up.',
    '- struggles: only things they said or the snapshot shows are hard, each with a brief, kind note. Leave empty if there are none.',
    '- nextExperiment: ONE small thing to try this week, concrete and doable in under 30 minutes, with a reason tied to what they wrote.',
    '- suggestedContext: up to 3 optional nudges for the app (kind focus, avoid or curious, with short text) that follow from the reflection. They are suggestions the person may ignore.',
    'Never diagnose, never judge progress, never invent things they did not say.',
  ].join('\n'),
  buildPrompt: (i) =>
    [
      `Reflection: ${i.reflection.title}\n${userContent(clip(i.reflection.body))}`,
      i.earlier.length
        ? `Earlier reflections, oldest first:\n${i.earlier.map((e) => userContent(`${e.title}\n${clip(e.body).slice(0, 2000)}`)).join('\n')}`
        : '',
      `Snapshot (facts, not opinions):\n- sessions in the last 14 days: ${i.snapshot.sessionsLast14Days} (${i.snapshot.minutesLast14Days} minutes)\n- concepts that felt hard last time: ${i.snapshot.hardConcepts.join(', ') || 'none'}\n- currently focusing on or avoiding: ${i.snapshot.activeContext.join('; ') || 'nothing set'}\n- goals: ${i.snapshot.goals.join('; ') || 'none'}`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  schema: reflectionAnalysisSchema,
  mock: (i): ReflectionAnalysis => {
    const hard = i.snapshot.hardConcepts[0];
    const first = sentences(i.reflection.body)[0];
    return {
      summary: first ? `You wrote: "${first.slice(0, 160)}"` : 'You took a moment to reflect.',
      themes: hard ? [hard] : [],
      struggles: i.snapshot.hardConcepts.slice(0, 2).map((about) => ({ about, note: 'This felt hard the last time you worked on it.' })),
      nextExperiment: hard
        ? { title: `Spend ten minutes on ${hard}, changing one thing at a time`, why: 'It came up as difficult, and small, careful tries are the quickest way to see what is going on.' }
        : { title: 'Pick one thing from this reflection and try it for ten minutes', why: 'Small tries turn a thought into something you can learn from.' },
      suggestedContext: hard ? [{ kind: 'focus', text: hard }] : [],
    };
  },
};

import type { PageContext } from './page-context';

export interface AskContext {
  /** What the person is looking at, in the panel header: "Ask about Open chords". */
  heading: string;
  /** The thing the question is about, or null on a page about nothing in particular. */
  subject: string | null;
  /** Questions worth asking here. Each is something the companion can answer from the person's own map, goals, projects and week. */
  starters: string[];
  /** Where the structured tools for this thing live (explain, quiz, note help), so the panel points at them rather than imitating them. */
  tools: Array<{ label: string; href: string }>;
}

const GENERIC = ['What should I learn today?', 'I only have 15 minutes. What should I do?', 'How was my week?', 'What have I been avoiding?'];

const q = (title: string) => `“${title}”`;

/**
 * The questions and shortcuts the Ask panel offers on each page. The companion answers about what to do next from the
 * person's own data (map, goals, projects, recent work), so the questions are about that. Explaining a topic or quizzing
 * on it is done by the topic's own tools, which the panel links to instead of pretending to replace.
 */
export function askContext(ctx: PageContext, title: string | null): AskContext {
  if (ctx.entity === 'concept' && ctx.originId) {
    const t = title ? q(title) : 'this topic';
    return {
      heading: title ? `Ask about ${title}` : 'Ask about this topic',
      subject: title ? `the topic ${q(title)}` : null,
      starters: [`Is ${t} a good next step for me?`, `How could I practise ${t} this week?`, `How does ${t} fit my goals?`],
      tools: [{ label: 'Explain it differently, see examples or take a quiz', href: `/map/${ctx.originId}#learn` }],
    };
  }
  if (ctx.entity === 'project' && ctx.originId) {
    const t = title ? q(title) : 'this project';
    return {
      heading: title ? `Ask about ${title}` : 'Ask about this project',
      subject: title ? `the project ${q(title)}` : null,
      starters: [`Help me plan the next step for ${t}`, `What knowledge am I missing for ${t}?`, `Which topics should I study for ${t}?`],
      tools: [],
    };
  }
  if (ctx.entity === 'goal' && ctx.originId) {
    const t = title ? q(title) : 'this goal';
    return {
      heading: title ? `Ask about ${title}` : 'Ask about this goal',
      subject: title ? `the goal ${q(title)}` : null,
      starters: [`What should I focus on to reach ${t}?`, `Which topics serve ${t}?`, `What have I done toward ${t} lately?`],
      tools: [],
    };
  }
  if (ctx.originType === 'page:notes') {
    return {
      heading: 'Ask',
      subject: null,
      starters: ['What have I been writing about lately?', 'What should I learn today?', 'What have I been avoiding?'],
      tools: [{ label: 'To improve, summarise or find topics in a note, open the note and use its AI help', href: '/notes' }],
    };
  }
  if (ctx.originType === 'page:week' || ctx.originType === 'page:history' || ctx.originType === 'page:reflect') {
    return { heading: 'Ask about your week', subject: null, starters: ['How was my week?', 'What have I been avoiding?', 'What should I do differently next week?'], tools: [] };
  }
  if (ctx.originType === 'page:today') {
    return { heading: 'Ask', subject: null, starters: ['What should I learn today?', 'I only have 15 minutes. What should I do?', 'What have I been avoiding?'], tools: [] };
  }
  return { heading: 'Ask', subject: null, starters: GENERIC, tools: [] };
}

const MAX_MESSAGE = 1000;

/** The question as the companion receives it: with what it is about, so "Quiz me" means this topic. Capped to the API's limit. */
export function frameQuestion(subject: string | null, message: string): string {
  const text = subject ? `About ${subject}: ${message}` : message;
  return text.length > MAX_MESSAGE ? text.slice(0, MAX_MESSAGE) : text;
}

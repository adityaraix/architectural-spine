import type { Lesson } from '@/types/api';

export interface FindLink {
  label: string;
  url: string;
}

/**
 * Places to find more on a topic, as searches built from its name. They are search addresses, not recommendations
 * of a particular page, so nothing here can be invented or go stale.
 */
export function findMoreLinks(query: string): FindLink[] {
  const q = encodeURIComponent(query.trim());
  return [
    { label: 'Wikipedia', url: `https://en.wikipedia.org/w/index.php?search=${q}` },
    { label: 'YouTube', url: `https://www.youtube.com/results?search_query=${q}` },
    { label: 'Khan Academy', url: `https://www.khanacademy.org/search?page_type=search&search_query=${q}` },
    { label: 'Web search', url: `https://duckduckgo.com/?q=${q}` },
  ];
}

/** The lesson as Markdown, to add to the topic's own explanation. Questions are left out; they are for testing yourself. */
export function lessonToMarkdown(lesson: Lesson, title: string): string {
  const parts = [`## Lesson: ${title}`, lesson.summary, ...lesson.sections.map((s) => `### ${s.heading}\n\n${s.body}`)];
  if (lesson.keyPoints.length) parts.push(`### Key points\n\n${lesson.keyPoints.map((k) => `- ${k}`).join('\n')}`);
  return parts.join('\n\n');
}

export type Mark = 'knew' | 'missed';

/** Shuffles a copy, so the order of questions changes each time without touching the lesson. */
export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What to say after a round of self-testing, and how long to log it as. About a minute per question, at least five. */
export function summariseRound(marks: Mark[]): { knew: number; missed: number; minutes: number; message: string } {
  const knew = marks.filter((m) => m === 'knew').length;
  const missed = marks.length - knew;
  const minutes = Math.max(5, marks.length);
  const message =
    marks.length === 0 ? 'No questions answered.' : missed === 0 ? 'You knew them all. Try explaining the topic from memory next.' : knew === 0 ? 'None this time. Read the lesson again, then retry.' : `You knew ${knew} of ${marks.length}. Look again at what you missed.`;
  return { knew, missed, minutes, message };
}

export const MIN_MATERIAL_CHARS = 40;
export const MAX_MATERIAL_CHARS = 20000;

/** The kind to file a new piece of material under, from what was given. */
export function materialKind(url: string): 'youtube' | 'url' | 'article' {
  const u = url.trim();
  if (!u) return 'article';
  try {
    const host = new URL(u).hostname.replace(/^www\./, '');
    return host === 'youtu.be' || host.endsWith('youtube.com') ? 'youtube' : 'url';
  } catch {
    return 'url';
  }
}

/** What is wrong with the material a person is adding, in plain words, or null if it is fine. */
export function materialProblem(input: { title: string; url: string; text: string }): string | null {
  if (!input.title.trim()) return 'Give it a name.';
  const url = input.url.trim();
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return 'The link should start with http:// or https://.';
    } catch {
      return 'That does not look like a web address.';
    }
  }
  const text = input.text.trim();
  if (!url && text.length < MIN_MATERIAL_CHARS) return `Paste some text (at least ${MIN_MATERIAL_CHARS} characters) or give a link to a readable page.`;
  if (text.length > MAX_MATERIAL_CHARS) return `That is too long to paste (over ${MAX_MATERIAL_CHARS.toLocaleString()} characters). Attach it as a PDF instead.`;
  return null;
}

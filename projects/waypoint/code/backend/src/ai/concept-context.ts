/**
 * What an AI task about ONE topic is told, and nothing more. The whole point is to keep prompts small
 * and private: the topic, a handful of its neighbours, the person's goal, and a few short note
 * excerpts. Never the whole map, the whole history, or every note.
 *
 * This file is pure shaping (caps and trimming). Gathering the data from the database is in
 * `modules/ai/concept-context.ts`.
 */
export const LIMITS = {
  body: 1500,
  summary: 400,
  goal: 300,
  neighbours: 8,
  title: 120,
  notes: 3,
  note: 160,
} as const;

export interface ConceptContext {
  title: string;
  kind: string;
  summary?: string;
  /** The start of what the person has written about it. */
  body?: string;
  /** Titles of what it needs first. */
  needs: string[];
  /** Titles of what builds on it. */
  leadsTo: string[];
  /** What they want to achieve: the space's stated goal, else an active goal. */
  goal?: string;
  /** Level, reason, style and time in plain words. */
  learner?: string;
  /** Short excerpts of notes about this topic. */
  notes: string[];
  spaceName: string;
  domain: string;
  /** Domain notes from the space's pack, if it has one. */
  hints?: string;
}

export const clip = (text: string | null | undefined, max: number): string | undefined => {
  const t = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return undefined;
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

/** Titles trimmed, de-duplicated, capped. */
export const titles = (list: string[], max: number = LIMITS.neighbours): string[] => [...new Set(list.map((t) => clip(t, LIMITS.title)).filter((t): t is string => Boolean(t)))].slice(0, max);

export interface RawConceptContext {
  title: string;
  kind: string;
  summary?: string | null;
  bodyMd?: string | null;
  needs: string[];
  leadsTo: string[];
  goal?: string | null;
  learner?: string | null;
  notes: Array<{ title: string; excerpt: string }>;
  spaceName: string;
  domain: string;
  hints?: string | null;
}

export function shapeConceptContext(raw: RawConceptContext): ConceptContext {
  // The body keeps its line breaks (code blocks need them) but is cut to size.
  const body = raw.bodyMd?.trim() ? raw.bodyMd.trim().slice(0, LIMITS.body) : undefined;
  return {
    title: clip(raw.title, LIMITS.title) ?? 'Untitled',
    kind: raw.kind,
    summary: clip(raw.summary, LIMITS.summary),
    body,
    needs: titles(raw.needs),
    leadsTo: titles(raw.leadsTo),
    goal: clip(raw.goal, LIMITS.goal),
    learner: raw.learner || undefined,
    notes: raw.notes
      .slice(0, LIMITS.notes)
      .map((n) => clip([n.title, n.excerpt].filter((x) => x && x.trim()).join(': '), LIMITS.note))
      .filter((n): n is string => Boolean(n)),
    spaceName: clip(raw.spaceName, LIMITS.title) ?? '',
    domain: raw.domain,
    hints: raw.hints || undefined,
  };
}

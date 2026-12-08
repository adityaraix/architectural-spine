import { z } from 'zod';
import type { AiTask } from '../task';

export const MAX_LINK_SUGGESTIONS = 30;
export const MIN_CONCEPTS = 4;

const linkTypes = ['builds_on', 'related_to'] as const;

export const linkSuggestionSchema = z.object({
  from: z.string().min(1).max(20),
  to: z.string().min(1).max(20),
  type: z.enum(linkTypes),
  reason: z.string().max(200).default(''),
});

export const suggestLinksSchema = z.object({ links: z.array(linkSuggestionSchema).max(MAX_LINK_SUGGESTIONS) });
export type LinkSuggestion = z.infer<typeof linkSuggestionSchema>;
export type SuggestLinks = z.infer<typeof suggestLinksSchema>;

export interface LinkContext {
  alias: string;
  title: string;
  kind: string;
}

export interface LinkStats {
  droppedUnknown: number;
  droppedDuplicates: number;
  droppedCycles: number;
}

export interface ExistingLink {
  from: string;
  to: string;
  type: 'builds_on' | 'related_to' | 'part_of';
}

/**
 * Semantic checks for suggested links. Aliases are the short handles the
 * model was shown; `known` maps them to real concepts. Dropped: unknown
 * aliases, self-links, links involving an area (areas group things, they
 * aren't prerequisites), exact duplicates, anything that repeats a link
 * that already exists (related_to counts both ways), and any builds_on
 * that would close a loop through the existing or already-accepted graph.
 */
export function cleanLinkSuggestions(
  suggested: LinkSuggestion[],
  known: Map<string, { kind: string }>,
  existing: ExistingLink[],
): { links: LinkSuggestion[]; stats: LinkStats } {
  const stats: LinkStats = { droppedUnknown: 0, droppedDuplicates: 0, droppedCycles: 0 };
  const seen = new Set<string>();
  const pairKey = (a: string, b: string, type: string) => (type === 'related_to' ? [a, b].sort().join('|') : `${a}|${b}`) + `|${type}`;

  const prerequisites = new Map<string, Set<string>>();
  for (const link of existing) {
    seen.add(pairKey(link.from, link.to, link.type));
    if (link.type === 'builds_on') prerequisites.set(link.from, (prerequisites.get(link.from) ?? new Set()).add(link.to));
  }

  const reaches = (start: string, target: string) => {
    const stack = [start];
    const visited = new Set<string>();
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current === target) return true;
      if (visited.has(current)) continue;
      visited.add(current);
      for (const next of prerequisites.get(current) ?? []) stack.push(next);
    }
    return false;
  };

  const links: LinkSuggestion[] = [];
  for (const link of suggested) {
    const from = known.get(link.from);
    const to = known.get(link.to);
    if (!from || !to || link.from === link.to || from.kind === 'area' || to.kind === 'area') {
      stats.droppedUnknown += 1;
      continue;
    }
    const key = pairKey(link.from, link.to, link.type);
    if (seen.has(key)) {
      stats.droppedDuplicates += 1;
      continue;
    }
    if (link.type === 'builds_on' && reaches(link.to, link.from)) {
      stats.droppedCycles += 1;
      continue;
    }
    seen.add(key);
    if (link.type === 'builds_on') prerequisites.set(link.from, (prerequisites.get(link.from) ?? new Set()).add(link.to));
    links.push({ ...link, reason: link.reason.trim() });
  }
  return { links, stats };
}

export interface SuggestLinksInput {
  spaceName: string;
  concepts: LinkContext[];
  existing: Array<{ from: string; to: string; type: string }>;
}

export const suggestLinksTask: AiTask<SuggestLinksInput, SuggestLinks> = {
  name: 'suggest_links',
  version: 1,
  maxOutputTokens: 3000,
  system: [
    "Suggest missing connections between concepts already in a person's knowledge map. Concepts have aliases like x1, x2.",
    '- type "builds_on": `from` builds on `to`, meaning `to` is a prerequisite that should be understood first.',
    '- type "related_to": the concepts illuminate each other but neither is a prerequisite.',
    '- Only suggest links that would genuinely help someone decide what to learn next. Prefer a few strong links over many weak ones. Never more than 30.',
    '- Do not repeat links listed under <existing_links>. Do not link a concept to itself. Never involve a concept of kind "area".',
    '- Give each link a one-sentence reason.',
    '- Use only the aliases provided.',
  ].join('\n'),
  buildPrompt: (input) =>
    [
      `Space: ${input.spaceName}`,
      `<concepts>\n${input.concepts.map((c) => `${c.alias}: ${c.title} (${c.kind})`).join('\n')}\n</concepts>`,
      `<existing_links>\n${input.existing.map((l) => `${l.from} ${l.type} ${l.to}`).join('\n')}\n</existing_links>`,
    ].join('\n\n'),
  schema: suggestLinksSchema,
  mock: (input): SuggestLinks => {
    const items = input.concepts.filter((c) => c.kind !== 'area');
    const links: LinkSuggestion[] = [];
    for (let i = 0; i + 1 < items.length && links.length < 3; i += 2) {
      links.push({ from: items[i + 1].alias, to: items[i].alias, type: 'related_to', reason: `${items[i].title} and ${items[i + 1].title} come up together.` });
    }
    return { links };
  },
};

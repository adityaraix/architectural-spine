import { z } from 'zod';
import { userContent, type AiTask } from '../task';

export const MAX_NODES = 80;

const KINDS = ['area', 'concept', 'skill', 'technique', 'tool'] as const;

export const mapNodeSchema = z.object({
  /** Short local handle (n1, n2, ...) used to wire nodes together. Never a database id. */
  ref: z.string().min(1).max(20),
  title: z.string().min(1).max(120),
  kind: z.enum(KINDS),
  summary: z.string().max(300).optional(),
  /** The area this item belongs to. Areas have none. */
  parentRef: z.string().max(20).nullable().optional(),
  /** Refs of items worth understanding first. */
  buildsOn: z.array(z.string().max(20)).max(8).default([]),
  /**
   * Existing topics (aliases like x1) that need THIS one first. Lets an expansion propose a prerequisite of a
   * topic that is already in the map. Only aliases of existing, non-area topics are kept.
   */
  neededFor: z.array(z.string().max(20)).max(4).optional(),
  /** The user said they already know this. Applied as the "comfortable" label. */
  alreadyKnown: z.boolean().default(false),
  /** Which domain-pack module this came from (templates only). Metadata: the engine never reads it. */
  module: z.string().max(60).optional(),
});

export const starterMapSchema = z.object({
  nodes: z.array(mapNodeSchema).min(1).max(MAX_NODES),
});

export type MapNode = z.infer<typeof mapNodeSchema>;
export type StarterMap = z.infer<typeof starterMapSchema>;

export interface CleanStats {
  skippedExisting: number;
  droppedDuplicates: number;
  droppedLinks: number;
  /** Areas whose every item was dropped as a duplicate, so the area would have been empty. */
  droppedEmptyAreas: number;
}

const normalize = (title: string) => title.trim().replace(/\s+/g, ' ');
const key = (title: string) => normalize(title).toLowerCase();

/**
 * Semantic checks that a JSON schema can't express. Run on the model's
 * answer AND again on whatever the user edited, because anything arriving
 * over the API is untrusted:
 *
 *  - titles are trimmed; duplicates (within the map or against the concepts
 *    the user already has) are dropped, first one wins
 *  - refs must be unique
 *  - parentRef must point at an area; areas have no parent
 *  - buildsOn keeps only real, non-self, non-area targets between non-areas
 *  - any prerequisite that would close a cycle is dropped
 */
/**
 * Concepts the map may point at without recreating them, keyed by the short
 * alias the model was shown (x1, x2, ...). Used when extracting from text,
 * where a new concept can build on, or sit inside, something already in
 * the map. They are never created, edited or removed by an import.
 */
export type ExternalRefs = Map<string, { kind: string }>;

export function cleanStarterMap(
  map: StarterMap,
  existingTitles: string[],
  external: ExternalRefs = new Map(),
): { nodes: MapNode[]; stats: CleanStats } {
  const stats: CleanStats = { skippedExisting: 0, droppedDuplicates: 0, droppedLinks: 0, droppedEmptyAreas: 0 };
  const existing = new Set(existingTitles.map(key));
  const seenTitles = new Set<string>();
  // A new node can't reuse an alias that already stands for an existing concept.
  const seenRefs = new Set<string>(external.keys());
  const kept: MapNode[] = [];

  for (const node of map.nodes) {
    const title = normalize(node.title);
    if (!title) continue;
    if (existing.has(key(title))) {
      stats.skippedExisting += 1;
      continue;
    }
    if (seenTitles.has(key(title)) || seenRefs.has(node.ref)) {
      stats.droppedDuplicates += 1;
      continue;
    }
    seenTitles.add(key(title));
    seenRefs.add(node.ref);
    kept.push({ ...node, title });
  }

  // An area whose items were all dropped as duplicates would be added empty.
  // (An area the user emptied by hand had no items to begin with and stays.)
  const hadChildren = new Set(map.nodes.filter((n) => n.kind !== 'area' && n.parentRef).map((n) => n.parentRef!));
  const hasChildren = new Set(kept.filter((n) => n.kind !== 'area' && n.parentRef).map((n) => n.parentRef!));
  for (let i = kept.length - 1; i >= 0; i -= 1) {
    const node = kept[i];
    if (node.kind === 'area' && hadChildren.has(node.ref) && !hasChildren.has(node.ref)) {
      kept.splice(i, 1);
      stats.droppedEmptyAreas += 1;
    }
  }

  const byRef = new Map<string, { ref: string; kind: string }>(kept.map((n) => [n.ref, n]));
  for (const [alias, info] of external) byRef.set(alias, { ref: alias, kind: info.kind });
  const prerequisites = new Map<string, Set<string>>();

  // Would adding "from builds on to" let `to` reach `from` again?
  const reaches = (start: string, target: string): boolean => {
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

  const nodes = kept.map((node): MapNode => {
    const parent = node.kind !== 'area' && node.parentRef ? byRef.get(node.parentRef) : undefined;
    const parentRef = parent?.kind === 'area' ? parent.ref : null;

    const buildsOn: string[] = [];
    if (node.kind !== 'area') {
      for (const ref of new Set(node.buildsOn)) {
        const target = byRef.get(ref);
        if (!target || target.kind === 'area' || ref === node.ref || reaches(ref, node.ref)) {
          stats.droppedLinks += 1;
          continue;
        }
        buildsOn.push(ref);
        prerequisites.set(node.ref, (prerequisites.get(node.ref) ?? new Set()).add(ref));
      }
    } else {
      stats.droppedLinks += node.buildsOn.length;
    }

    // Existing topics that need this one first: only real, existing, non-area aliases survive.
    const neededFor: string[] = [];
    for (const ref of new Set(node.neededFor ?? [])) {
      const target = external.get(ref);
      if (node.kind === 'area' || !target || target.kind === 'area') {
        stats.droppedLinks += 1;
        continue;
      }
      neededFor.push(ref);
    }

    return { ...node, parentRef, buildsOn, neededFor: neededFor.length ? neededFor : undefined };
  });

  return { nodes, stats };
}

export interface StarterMapInput {
  description: string;
  known?: string;
  interests?: string;
  spaceName: string;
  domain: string;
  existingTitles: string[];
  goals: string[];
  /** A plain-words description of the learner (level, why, style, time), if they said. */
  learner?: string;
  /** Domain notes from the space's pack, if it has one. */
  hints?: string;
}

export const starterMapTask: AiTask<StarterMapInput, StarterMap> = {
  name: 'starter_map',
  version: 2,
  maxOutputTokens: 6000,
  system: [
    'Design a starter knowledge map for someone who wants to learn something. It is a graph, not a course: there is no "finish", no levels, no deadlines and no mastery scores.',
    'Return a flat list of nodes. Each node has a short ref (n1, n2, ...), a title, and a kind.',
    '- kind "area" is a broad theme (3 to 7 of them). Areas have no parentRef and no buildsOn.',
    '- every other node is a single learnable thing (kind concept, skill, technique or tool) with a one-sentence summary and a parentRef pointing at the ref of its area.',
    '- buildsOn lists the refs of items that are worth understanding before this one. Only reference nodes in your own list. Keep it sparse: only true prerequisites.',
    '- aim for 20 to 40 nodes in total unless the request is narrow; never more than 80.',
    '- set alreadyKnown to true only for things the person says they already know.',
    '- use plain, specific titles. Do not repeat anything listed in <existing_concepts>.',
    '- fit the map to the learner described in <learner>: for a beginner keep it small and start with basics; for someone advanced skip the basics; favour things to do over things to read for a practical learner; do not assume more time than they have.',
    '- reflect the person\'s stated interests and goals; treat any artists or examples they name as inspiration for what to understand, not things to copy.',
  ].join('\n'),
  buildPrompt: (input) =>
    [
      `Space: ${input.spaceName} (domain: ${input.domain})`,
      `What they want to learn:\n${userContent(input.description)}`,
      input.known ? `What they already know:\n${userContent(input.known)}` : '',
      input.interests ? `Interests and inspirations:\n${userContent(input.interests)}` : '',
      input.learner ? `<learner>\n${input.learner}\n</learner>` : '',
      input.goals.length ? `Their current goals:\n${userContent(input.goals.join('\n'))}` : '',
      input.hints ? `Domain notes: ${input.hints}` : '',
      `<existing_concepts>\n${input.existingTitles.slice(0, 150).join('\n')}\n</existing_concepts>`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  schema: starterMapSchema,
  // Canned answer for the offline mock provider: a small, valid, realistic shape.
  mock: (input): StarterMap => {
    // First sentence, cut at a word boundary, so the demo titles read naturally.
    const sentence = normalize(input.description).split(/[.!?]/)[0] ?? '';
    const words = sentence.split(' ');
    let topic = '';
    for (const word of words) {
      if ((topic + ' ' + word).trim().length > 32) break;
      topic = (topic + ' ' + word).trim();
    }
    topic = topic || 'Your topic';
    return {
      nodes: [
        { ref: 'n1', title: `${topic}: foundations`, kind: 'area', buildsOn: [], alreadyKnown: false },
        { ref: 'n2', title: `${topic}: practice`, kind: 'area', buildsOn: [], alreadyKnown: false },
        { ref: 'n3', title: 'Core vocabulary', kind: 'concept', summary: 'The basic terms you will meet everywhere.', parentRef: 'n1', buildsOn: [], alreadyKnown: false },
        { ref: 'n4', title: 'How the pieces fit together', kind: 'concept', summary: 'A mental model connecting the basics.', parentRef: 'n1', buildsOn: ['n3'], alreadyKnown: false },
        { ref: 'n5', title: 'A first small exercise', kind: 'skill', summary: 'Something short you can try today.', parentRef: 'n2', buildsOn: ['n3'], alreadyKnown: false },
        { ref: 'n6', title: 'Common techniques', kind: 'technique', summary: 'Methods people reach for most often.', parentRef: 'n2', buildsOn: ['n4', 'n5'], alreadyKnown: false },
        { ref: 'n7', title: 'Tools worth knowing', kind: 'tool', summary: 'The handful of tools that matter early on.', parentRef: 'n2', buildsOn: [], alreadyKnown: false },
      ],
    };
  },
};

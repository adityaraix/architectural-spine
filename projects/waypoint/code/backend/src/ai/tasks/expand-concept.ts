import { z } from 'zod';
import type { ConceptContext } from '../concept-context';
import { userContent, type AiTask } from '../task';
import { mapNodeSchema, type MapNode } from './starter-map';
import { describeConcept } from './concept-help';

export const MAX_EXPANSION = 10;

export const expansionSchema = z.object({ nodes: z.array(mapNodeSchema).max(MAX_EXPANSION) });
export type Expansion = z.infer<typeof expansionSchema>;

export interface ExpansionInput {
  context: ConceptContext;
  /** alias -> topic the model may connect to. x1 is always the topic being expanded. */
  refs: Array<{ alias: string; title: string; kind: string }>;
  existingTitles: string[];
}

export const expandConceptTask: AiTask<ExpansionInput, Expansion> = {
  name: 'expand_concept',
  version: 1,
  maxOutputTokens: 2500,
  system: [
    'Break a topic in a learner\'s knowledge map into smaller topics worth learning, as nodes to add to the map.',
    '- Propose 3 to 8 nodes. Each has a short ref (n1, n2, ...), a title, a kind (concept, skill, technique or tool) and a one-sentence summary. Never use kind "area".',
    '- The topic being expanded is x1. Use aliases (x1, x2, ...) from <existing_topics> to connect.',
    '- A node the learner needs BEFORE x1 (a prerequisite, such as "Lexical scope" for "Closures") gets neededFor: ["x1"].',
    '- A node that builds on x1 (an application, a common mistake, a next step) gets buildsOn: ["x1"].',
    '- Nodes may also build on each other by ref. Keep links sparse and true.',
    '- Do not repeat anything already in <existing_topics> or <all_titles>.',
    '- Fit the learner: for a beginner prefer prerequisites and basics; for someone advanced prefer applications and pitfalls.',
  ].join('\n'),
  buildPrompt: ({ context, refs, existingTitles }) =>
    [
      describeConcept(context),
      `<existing_topics>\n${refs.map((r) => `${r.alias}: ${r.title} (${r.kind})`).join('\n')}\n</existing_topics>`,
      `<all_titles>\n${existingTitles.slice(0, 150).map((t) => t.replace(/\s+/g, ' ')).join('\n')}\n</all_titles>`,
      userContent(`Expand the topic "${context.title}".`),
    ].join('\n\n'),
  schema: expansionSchema,
  mock: ({ context }): Expansion => ({
    nodes: [
      { ref: 'n1', title: `Foundations of ${context.title}`, kind: 'concept', summary: `What you need to understand before ${context.title}.`, buildsOn: [], neededFor: ['x1'], alreadyKnown: false },
      { ref: 'n2', title: `Practical uses of ${context.title}`, kind: 'skill', summary: `Where ${context.title} shows up in real work.`, buildsOn: ['x1'], alreadyKnown: false },
      { ref: 'n3', title: `Common mistakes with ${context.title}`, kind: 'concept', summary: `The slips people make most often.`, buildsOn: ['x1'], alreadyKnown: false },
    ] satisfies MapNode[],
  }),
};

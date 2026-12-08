import { shapeConceptContext, type ConceptContext } from '../../ai/concept-context';
import { db } from '../../db/client';
import { NotFoundError } from '../../lib/errors';
import { describeLearner } from '../../packs/personalize';
import { packForDomain } from '../../packs';
import { getConceptWorkspace } from '../concepts/service';
import { readProfile } from '../spaces/profile';

export interface GatheredContext {
  conceptId: string;
  spaceId: string;
  context: ConceptContext;
  /** The neighbours with their ids, so an expansion can connect new topics to them. */
  neighbours: Array<{ id: string; title: string; kind: string }>;
}

/**
 * Reads what one topic's AI tasks may be told. Everything is scoped to the caller and bounded: a
 * handful of neighbouring titles, a few short note excerpts, one goal. A topic that is not yours is
 * reported as not found.
 */
export async function gatherConceptContext(userId: string, conceptId: string): Promise<GatheredContext> {
  const concept = await db.concept.findFirst({ where: { id: conceptId, userId } });
  if (!concept) throw new NotFoundError('Concept');

  const [space, outgoing, incoming, goals, workspace] = await Promise.all([
    db.space.findFirstOrThrow({ where: { id: concept.spaceId, userId }, select: { name: true, domainKey: true, settings: true } }),
    db.conceptLink.findMany({ where: { userId, fromConceptId: concept.id, type: 'builds_on' }, include: { toConcept: { select: { id: true, title: true, kind: true } } }, orderBy: { createdAt: 'desc' }, take: 12 }),
    db.conceptLink.findMany({ where: { userId, toConceptId: concept.id, type: 'builds_on' }, include: { fromConcept: { select: { id: true, title: true, kind: true } } }, orderBy: { createdAt: 'desc' }, take: 12 }),
    db.goal.findMany({ where: { userId, spaceId: concept.spaceId, status: 'active' }, select: { title: true }, orderBy: { createdAt: 'desc' }, take: 1 }),
    getConceptWorkspace(userId, concept),
  ]);

  const profile = readProfile(space.settings);
  const needs = outgoing.map((l) => l.toConcept);
  const leadsTo = incoming.map((l) => l.fromConcept);

  return {
    conceptId: concept.id,
    spaceId: concept.spaceId,
    neighbours: [...needs, ...leadsTo].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i).slice(0, 12),
    context: shapeConceptContext({
      title: concept.title,
      kind: concept.kind,
      summary: concept.summary,
      bodyMd: concept.bodyMd,
      needs: needs.map((c) => c.title),
      leadsTo: leadsTo.map((c) => c.title),
      goal: profile?.goal ?? goals[0]?.title,
      learner: describeLearner(profile),
      notes: workspace.notes.map((n) => ({ title: n.title, excerpt: n.excerpt })),
      spaceName: space.name,
      domain: space.domainKey,
      hints: packForDomain(space.domainKey)?.promptHints,
    }),
  };
}

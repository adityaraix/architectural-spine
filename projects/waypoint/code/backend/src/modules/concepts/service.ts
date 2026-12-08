import type { ConceptKind, ConceptLinkType, ConceptStatus } from '@prisma/client';
import { db } from '../../db/client';
import { slugify } from '../../lib/slug';
import { ConflictError, NotFoundError, ValidationError } from '../../lib/errors';
import { wouldCreateCycle } from './graph';
import { assertSpaceOwned } from '../spaces/service';
import { listNotesMentioning, noteExcerpt } from '../notes/service';

/**
 * Finds a slug that's unique within the space, appending `-2`, `-3`, ... on
 * collision. Personal spaces hold at most a few thousand concepts, so this
 * read-then-write loop is far simpler than a DB sequence or advisory lock
 * and the race window (two requests creating the same title at once) isn't
 * worth guarding against for a single-user app.
 */
export async function uniqueSlug(spaceId: string, title: string, excludeId?: string): Promise<string> {
  const base = slugify(title) || 'concept';
  let candidate = base;
  let suffix = 2;

  for (;;) {
    const existing = await db.concept.findUnique({
      where: { spaceId_slug: { spaceId, slug: candidate } },
      select: { id: true },
    });

    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export interface CreateConceptInput {
  userId: string;
  spaceId: string;
  title: string;
  kind: ConceptKind;
  summary?: string;
  bodyMd?: string;
  status?: ConceptStatus;
  module?: string;
}

export async function createConcept(input: CreateConceptInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  const slug = await uniqueSlug(input.spaceId, input.title);
  return db.concept.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      title: input.title,
      slug,
      kind: input.kind,
      summary: input.summary,
      bodyMd: input.bodyMd,
      status: input.status,
      module: input.module,
    },
  });
}

export interface ListConceptsFilters {
  status?: ConceptStatus;
  kind?: ConceptKind;
}

export async function listConcepts(userId: string, spaceId: string, filters: ListConceptsFilters) {
  return db.concept.findMany({
    where: { userId, spaceId, status: filters.status, kind: filters.kind },
    orderBy: { title: 'asc' },
  });
}

export async function getConceptOrThrow(userId: string, id: string) {
  const concept = await db.concept.findFirst({ where: { id, userId } });
  if (!concept) throw new NotFoundError('Concept');
  return concept;
}

export interface UpdateConceptInput {
  title?: string;
  kind?: ConceptKind;
  summary?: string | null;
  bodyMd?: string | null;
  status?: ConceptStatus | null;
  starred?: boolean;
  module?: string | null;
}

export async function updateConcept(userId: string, id: string, input: UpdateConceptInput) {
  const existing = await getConceptOrThrow(userId, id);
  const slug = input.title && input.title !== existing.title ? await uniqueSlug(existing.spaceId, input.title, id) : undefined;

  return db.concept.update({
    where: { id },
    data: { ...input, ...(slug ? { slug } : {}) },
  });
}

export async function deleteConcept(userId: string, id: string) {
  await getConceptOrThrow(userId, id);
  await db.concept.delete({ where: { id } });
}

export async function getConceptNeighbourhood(userId: string, conceptId: string) {
  const outgoing = await db.conceptLink.findMany({
    where: { userId, fromConceptId: conceptId },
    include: { toConcept: true },
    orderBy: { createdAt: 'desc' },
  });

  const incoming = await db.conceptLink.findMany({
    where: { userId, toConceptId: conceptId },
    include: { fromConcept: true },
    orderBy: { createdAt: 'desc' },
  });

  return {
    outgoing: outgoing.map((link) => ({ link, concept: link.toConcept })),
    incoming: incoming.map((link) => ({ link, concept: link.fromConcept })),
  };
}

export interface CreateLinkInput {
  userId: string;
  fromConceptId: string;
  toConceptId: string;
  type: ConceptLinkType;
  note?: string;
}

export async function createLink(input: CreateLinkInput) {
  const { userId, fromConceptId, toConceptId, type, note } = input;
  if (fromConceptId === toConceptId) throw new ValidationError('A concept cannot link to itself');

  // Confirms both concepts belong to the caller. Deliberately not checking
  // they're in the same space -- see IMPLEMENTATION_PLAN.md §13.4.
  await getConceptOrThrow(userId, fromConceptId);
  await getConceptOrThrow(userId, toConceptId);

  if (type === 'builds_on' || type === 'part_of') {
    if (await wouldCreateCycle(db, userId, type, fromConceptId, toConceptId)) {
      throw new ConflictError(`This link would create a cycle in "${type}"`);
    }
  }

  if (type === 'part_of') {
    const existingParent = await db.conceptLink.findFirst({
      where: { userId, type: 'part_of', fromConceptId },
      select: { id: true },
    });
    if (existingParent) {
      throw new ConflictError('This concept already has a parent area. Remove the existing link first.');
    }
  }

  const existing = await db.conceptLink.findUnique({
    where: { fromConceptId_toConceptId_type: { fromConceptId, toConceptId, type } },
    select: { id: true },
  });
  if (existing) throw new ConflictError('This link already exists');

  return db.conceptLink.create({ data: { userId, fromConceptId, toConceptId, type, note } });
}

export async function deleteLink(userId: string, linkId: string) {
  const link = await db.conceptLink.findFirst({ where: { id: linkId, userId }, select: { id: true } });
  if (!link) throw new NotFoundError('Link');
  await db.conceptLink.delete({ where: { id: linkId } });
}

/**
 * Records "not now" for a status suggestion on the concept itself. The
 * suggestion stays quiet for 30 days, or until another session is logged,
 * whichever comes first (see engine/status.ts).
 */
export async function dismissStatusNudge(userId: string, id: string) {
  const concept = await getConceptOrThrow(userId, id);
  const metadata = (concept.metadata && typeof concept.metadata === 'object' ? concept.metadata : {}) as Record<string, unknown>;
  return db.concept.update({
    where: { id },
    data: {
      metadata: { ...metadata, statusNudge: { dismissedAt: new Date().toISOString(), atEngagement: concept.engagementCount } },
    },
  });
}

/** Every link between concepts of one space, for drawing the map. */
export async function listLinks(userId: string, spaceId: string) {
  await assertSpaceOwned(userId, spaceId);
  return db.conceptLink.findMany({
    where: { userId, fromConcept: { spaceId }, toConcept: { spaceId } },
    select: { id: true, fromConceptId: true, toConceptId: true, type: true, note: true },
  });
}

export interface WorkspaceNote {
  id: string;
  title: string;
  /** First line of the note, for one with no title. */
  excerpt: string;
  updatedAt: Date;
  pinned: boolean;
  /** "link": the note mentions this topic as [[Topic]]. "beside": it was written in the side panel next to this topic's page. */
  via: 'link' | 'beside';
}

/**
 * Everything a topic's workspace shows besides the topic itself: the notes
 * that belong to it, what is saved to learn from, and plain facts about what
 * has been done. Facts are counts and dates straight from logged sessions;
 * nothing here estimates how well something is known.
 */
export async function getConceptWorkspace(userId: string, concept: { id: string; title: string; spaceId: string }) {
  const [linked, beside, resources, grouped] = await Promise.all([
    listNotesMentioning(userId, concept),
    db.note.findMany({
      where: { userId, archivedAt: null, originType: 'page:concept', originId: concept.id },
      select: { id: true, title: true, updatedAt: true, pinned: true, bodyMd: true },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    }),
    db.resource.findMany({
      where: { userId, resourceConcepts: { some: { conceptId: concept.id } } },
      select: { id: true, title: true, kind: true, status: true, url: true },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    }),
    db.practiceSession.groupBy({
      by: ['kind'],
      where: { userId, sessionConcepts: { some: { conceptId: concept.id } } },
      _count: { _all: true },
      _sum: { minutes: true },
      _max: { occurredAt: true },
    }),
  ]);

  // A note can be both linked and written beside; it is one note, listed once, as "written here" (the more specific of the two).
  const seen = new Set<string>();
  const notes: WorkspaceNote[] = [];
  const written = beside.map(({ bodyMd, ...x }) => ({ ...x, excerpt: noteExcerpt(bodyMd), via: 'beside' as const }));
  for (const n of [...written, ...linked.map((x) => ({ ...x, via: 'link' as const }))]) {
    if (seen.has(n.id)) continue;
    seen.add(n.id);
    notes.push(n);
  }
  notes.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  const byKind: Record<string, { count: number; lastAt: Date | null }> = {};
  let totalSessions = 0;
  let totalMinutes = 0;
  let lastAt: Date | null = null;
  for (const g of grouped) {
    byKind[g.kind] = { count: g._count._all, lastAt: g._max.occurredAt };
    totalSessions += g._count._all;
    totalMinutes += g._sum.minutes ?? 0;
    if (g._max.occurredAt && (!lastAt || g._max.occurredAt > lastAt)) lastAt = g._max.occurredAt;
  }

  return { notes: notes.slice(0, 50), resources, facts: { totalSessions, totalMinutes, lastAt, byKind } };
}

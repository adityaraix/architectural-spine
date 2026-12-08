import { db } from '../../db/client';
import { deleteFilesWhere } from '../../storage/files';
import { NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';

export interface CreateCreationInput {
  userId: string;
  spaceId: string;
  projectId?: string;
  sessionId?: string;
  title: string;
  kind: string;
  url?: string;
  descriptionMd?: string;
  conceptIds: string[];
  metadata: Record<string, string | number | boolean>;
}

async function assertProjectOwned(userId: string, id: string) {
  const row = await db.project.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw new NotFoundError('Project');
}

async function assertSessionOwned(userId: string, id: string) {
  const row = await db.practiceSession.findFirst({ where: { id, userId }, select: { id: true } });
  if (!row) throw new NotFoundError('Session');
}

async function assertConceptsOwned(userId: string, ids: string[]) {
  if (ids.length === 0) return;
  const count = await db.concept.count({ where: { id: { in: ids }, userId } });
  if (count !== ids.length) throw new NotFoundError('Concept');
}

export async function createCreation(input: CreateCreationInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  if (input.projectId) await assertProjectOwned(input.userId, input.projectId);
  if (input.sessionId) await assertSessionOwned(input.userId, input.sessionId);
  await assertConceptsOwned(input.userId, input.conceptIds);

  return db.creation.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      projectId: input.projectId,
      sessionId: input.sessionId,
      title: input.title,
      kind: input.kind,
      url: input.url,
      descriptionMd: input.descriptionMd,
      metadata: input.metadata,
      creationConcepts: {
        create: input.conceptIds.map((conceptId) => ({ conceptId })),
      },
    },
    include: { creationConcepts: { include: { concept: true } } },
  });
}

export interface ListCreationsFilters {
  spaceId?: string;
  projectId?: string;
}

export async function listCreations(userId: string, filters: ListCreationsFilters) {
  return db.creation.findMany({
    where: { userId, spaceId: filters.spaceId, projectId: filters.projectId },
    include: { creationConcepts: { include: { concept: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getCreationOrThrow(userId: string, id: string) {
  const creation = await db.creation.findFirst({
    where: { id, userId },
    include: { creationConcepts: { include: { concept: true } } },
  });
  if (!creation) throw new NotFoundError('Creation');
  return creation;
}

export interface UpdateCreationInput {
  title?: string;
  kind?: string;
  url?: string | null;
  descriptionMd?: string | null;
}

export async function updateCreation(userId: string, id: string, input: UpdateCreationInput) {
  const existing = await db.creation.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new NotFoundError('Creation');
  return db.creation.update({ where: { id }, data: input });
}

export async function deleteCreation(userId: string, id: string) {
  const existing = await db.creation.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new NotFoundError('Creation');
  await deleteFilesWhere({ creationId: id });
  await db.creation.delete({ where: { id } });
}

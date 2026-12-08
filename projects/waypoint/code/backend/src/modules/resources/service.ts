import type { ResourceKind, ResourceStatus } from '@prisma/client';
import { db } from '../../db/client';
import { deleteFilesWhere } from '../../storage/files';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';

export type LinkType = 'concept' | 'project' | 'goal';

export const resourceInclude = {
  resourceConcepts: { include: { concept: { select: { id: true, title: true } } } },
  resourceProjects: { include: { project: { select: { id: true, title: true } } } },
  resourceGoals: { include: { goal: { select: { id: true, title: true } } } },
} as const;

async function assertTargetsOwned(userId: string, spaceId: string, type: LinkType, ids: string[]) {
  if (ids.length === 0) return;
  const unique = [...new Set(ids)];
  const where = { id: { in: unique }, userId, spaceId };
  const count =
    type === 'concept'
      ? await db.concept.count({ where })
      : type === 'project'
        ? await db.project.count({ where })
        : await db.goal.count({ where });
  if (count !== unique.length) throw new NotFoundError(type[0].toUpperCase() + type.slice(1));
}

export interface CreateResourceInput {
  userId: string;
  spaceId: string;
  kind: ResourceKind;
  title: string;
  url?: string;
  author?: string;
  summary?: string;
  status: ResourceStatus;
  tags: string[];
  conceptIds: string[];
  projectIds: string[];
  goalIds: string[];
  originType?: string;
  originId?: string;
}

export async function createResource(input: CreateResourceInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  await assertTargetsOwned(input.userId, input.spaceId, 'concept', input.conceptIds);
  await assertTargetsOwned(input.userId, input.spaceId, 'project', input.projectIds);
  await assertTargetsOwned(input.userId, input.spaceId, 'goal', input.goalIds);

  const unique = (ids: string[]) => [...new Set(ids)];
  return db.resource.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      kind: input.kind,
      title: input.title,
      url: input.url,
      author: input.author,
      summary: input.summary,
      status: input.status,
      tags: input.tags,
      originType: input.originType,
      originId: input.originId,
      resourceConcepts: { create: unique(input.conceptIds).map((conceptId) => ({ conceptId })) },
      resourceProjects: { create: unique(input.projectIds).map((projectId) => ({ projectId })) },
      resourceGoals: { create: unique(input.goalIds).map((goalId) => ({ goalId })) },
    },
    include: resourceInclude,
  });
}

export interface ListResourcesFilters {
  status?: ResourceStatus;
  conceptId?: string;
  projectId?: string;
  goalId?: string;
}

export async function listResources(userId: string, spaceId: string, filters: ListResourcesFilters) {
  return db.resource.findMany({
    where: {
      userId,
      spaceId,
      status: filters.status,
      resourceConcepts: filters.conceptId ? { some: { conceptId: filters.conceptId } } : undefined,
      resourceProjects: filters.projectId ? { some: { projectId: filters.projectId } } : undefined,
      resourceGoals: filters.goalId ? { some: { goalId: filters.goalId } } : undefined,
    },
    include: resourceInclude,
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getResourceOrThrow(userId: string, id: string) {
  const resource = await db.resource.findFirst({ where: { id, userId }, include: resourceInclude });
  if (!resource) throw new NotFoundError('Resource');
  return resource;
}

export interface UpdateResourceInput {
  kind?: ResourceKind;
  title?: string;
  url?: string | null;
  author?: string | null;
  summary?: string | null;
  status?: ResourceStatus;
  tags?: string[];
}

export async function updateResource(userId: string, id: string, input: UpdateResourceInput) {
  await getResourceOrThrow(userId, id);
  return db.resource.update({ where: { id }, data: input, include: resourceInclude });
}

export async function deleteResource(userId: string, id: string) {
  await getResourceOrThrow(userId, id);
  await deleteFilesWhere({ resourceId: id });
  await db.resource.delete({ where: { id } });
}

function linkCount(resource: Awaited<ReturnType<typeof getResourceOrThrow>>): number {
  return resource.resourceConcepts.length + resource.resourceProjects.length + resource.resourceGoals.length;
}

export async function linkResource(userId: string, id: string, type: LinkType, targetId: string) {
  const resource = await getResourceOrThrow(userId, id);
  await assertTargetsOwned(userId, resource.spaceId, type, [targetId]);

  try {
    if (type === 'concept') await db.resourceConcept.create({ data: { resourceId: id, conceptId: targetId } });
    else if (type === 'project') await db.resourceProject.create({ data: { resourceId: id, projectId: targetId } });
    else await db.resourceGoal.create({ data: { resourceId: id, goalId: targetId } });
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') throw new ConflictError('Already linked');
    throw error;
  }
  return getResourceOrThrow(userId, id);
}

/** The last link can't be removed: a resource must always help something. Delete the resource instead. */
export async function unlinkResource(userId: string, id: string, type: LinkType, targetId: string) {
  const resource = await getResourceOrThrow(userId, id);
  if (linkCount(resource) <= 1) {
    throw new ConflictError('A resource must stay linked to at least one concept, project or goal. Delete it instead.');
  }
  if (type === 'concept') await db.resourceConcept.deleteMany({ where: { resourceId: id, conceptId: targetId } });
  else if (type === 'project') await db.resourceProject.deleteMany({ where: { resourceId: id, projectId: targetId } });
  else await db.resourceGoal.deleteMany({ where: { resourceId: id, goalId: targetId } });
  return getResourceOrThrow(userId, id);
}

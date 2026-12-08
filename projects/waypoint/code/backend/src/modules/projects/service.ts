import type { ProjectConceptRole, ProjectStatus } from '@prisma/client';
import { db } from '../../db/client';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';

export interface CreateProjectInput {
  userId: string;
  spaceId: string;
  title: string;
  description?: string;
  status: ProjectStatus;
  nextStep?: string;
  originType?: string;
  originId?: string;
}

export async function createProject(input: CreateProjectInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  return db.project.create({ data: input });
}

export async function listProjects(userId: string, spaceId: string, status?: ProjectStatus) {
  return db.project.findMany({
    where: { userId, spaceId, status },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getProjectOrThrow(userId: string, id: string) {
  const project = await db.project.findFirst({
    where: { id, userId },
    include: {
      projectConcepts: { include: { concept: true } },
      creations: { orderBy: { createdAt: 'desc' } },
      practiceSessions: { orderBy: { occurredAt: 'desc' }, take: 20 },
    },
  });
  if (!project) throw new NotFoundError('Project');
  return project;
}

export interface UpdateProjectInput {
  title?: string;
  description?: string | null;
  status?: ProjectStatus;
  nextStep?: string | null;
}

export async function updateProject(userId: string, id: string, input: UpdateProjectInput) {
  const existing = await db.project.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new NotFoundError('Project');
  return db.project.update({ where: { id }, data: input });
}

export async function deleteProject(userId: string, id: string) {
  const existing = await db.project.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw new NotFoundError('Project');
  await db.project.delete({ where: { id } });
}

export async function linkProjectConcept(
  userId: string,
  projectId: string,
  conceptId: string,
  role: ProjectConceptRole,
) {
  const project = await db.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) throw new NotFoundError('Project');

  const concept = await db.concept.findFirst({ where: { id: conceptId, userId }, select: { id: true } });
  if (!concept) throw new NotFoundError('Concept');

  const existing = await db.projectConcept.findUnique({
    where: { projectId_conceptId: { projectId, conceptId } },
  });
  if (existing) throw new ConflictError('This concept is already linked to the project');

  return db.projectConcept.create({ data: { projectId, conceptId, role } });
}

export async function unlinkProjectConcept(userId: string, projectId: string, conceptId: string) {
  const project = await db.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
  if (!project) throw new NotFoundError('Project');

  await db.projectConcept.deleteMany({ where: { projectId, conceptId } });
}

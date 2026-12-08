import type { GoalStatus } from '@prisma/client';
import { db } from '../../db/client';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { resourceInclude } from '../resources/service';

async function assertConceptsOwned(userId: string, spaceId: string, ids: string[]) {
  if (ids.length === 0) return;
  const unique = [...new Set(ids)];
  const count = await db.concept.count({ where: { id: { in: unique }, userId, spaceId } });
  if (count !== unique.length) throw new NotFoundError('Concept');
}

async function assertProjectsOwned(userId: string, spaceId: string, ids: string[]) {
  if (ids.length === 0) return;
  const unique = [...new Set(ids)];
  const count = await db.project.count({ where: { id: { in: unique }, userId, spaceId } });
  if (count !== unique.length) throw new NotFoundError('Project');
}

export interface CreateGoalInput {
  userId: string;
  spaceId: string;
  title: string;
  why?: string;
  status: GoalStatus;
  conceptIds: string[];
  projectIds: string[];
}

const goalInclude = {
  goalConcepts: { include: { concept: true } },
  goalProjects: { include: { project: true } },
} as const;

export async function createGoal(input: CreateGoalInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  await assertConceptsOwned(input.userId, input.spaceId, input.conceptIds);
  await assertProjectsOwned(input.userId, input.spaceId, input.projectIds);

  return db.goal.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      title: input.title,
      why: input.why,
      status: input.status,
      goalConcepts: { create: [...new Set(input.conceptIds)].map((conceptId) => ({ conceptId })) },
      goalProjects: { create: [...new Set(input.projectIds)].map((projectId) => ({ projectId })) },
    },
    include: goalInclude,
  });
}

export async function listGoals(userId: string, spaceId: string, status?: GoalStatus) {
  return db.goal.findMany({
    where: { userId, spaceId, status },
    include: { _count: { select: { goalConcepts: true, goalProjects: true, resourceGoals: true } } },
    orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
  });
}

export async function getGoalOrThrow(userId: string, id: string) {
  const goal = await db.goal.findFirst({
    where: { id, userId },
    include: { ...goalInclude, resourceGoals: { include: { resource: { include: resourceInclude } } } },
  });
  if (!goal) throw new NotFoundError('Goal');
  return goal;
}

export interface UpdateGoalInput {
  title?: string;
  why?: string | null;
  status?: GoalStatus;
}

export async function updateGoal(userId: string, id: string, input: UpdateGoalInput) {
  await getGoalOrThrow(userId, id);
  return db.goal.update({ where: { id }, data: input });
}

export async function deleteGoal(userId: string, id: string) {
  await getGoalOrThrow(userId, id);
  await db.goal.delete({ where: { id } });
}

export async function linkGoalConcept(userId: string, goalId: string, conceptId: string) {
  const goal = await getGoalOrThrow(userId, goalId);
  await assertConceptsOwned(userId, goal.spaceId, [conceptId]);
  const existing = await db.goalConcept.findUnique({ where: { goalId_conceptId: { goalId, conceptId } } });
  if (existing) throw new ConflictError('This concept is already linked to the goal');
  return db.goalConcept.create({ data: { goalId, conceptId } });
}

export async function unlinkGoalConcept(userId: string, goalId: string, conceptId: string) {
  await getGoalOrThrow(userId, goalId);
  await db.goalConcept.deleteMany({ where: { goalId, conceptId } });
}

export async function linkGoalProject(userId: string, goalId: string, projectId: string) {
  const goal = await getGoalOrThrow(userId, goalId);
  await assertProjectsOwned(userId, goal.spaceId, [projectId]);
  const existing = await db.goalProject.findUnique({ where: { goalId_projectId: { goalId, projectId } } });
  if (existing) throw new ConflictError('This project is already linked to the goal');
  return db.goalProject.create({ data: { goalId, projectId } });
}

export async function unlinkGoalProject(userId: string, goalId: string, projectId: string) {
  await getGoalOrThrow(userId, goalId);
  await db.goalProject.deleteMany({ where: { goalId, projectId } });
}

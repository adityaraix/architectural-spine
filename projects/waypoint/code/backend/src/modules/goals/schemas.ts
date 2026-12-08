import { GoalStatus } from '@prisma/client';
import { z } from 'zod';

export const createGoalSchema = z.object({
  spaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  why: z.string().max(2000).optional(),
  status: z.nativeEnum(GoalStatus).default(GoalStatus.active),
  conceptIds: z.array(z.string().uuid()).max(50).default([]),
  projectIds: z.array(z.string().uuid()).max(50).default([]),
});

export const updateGoalSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  why: z.string().max(2000).nullable().optional(),
  status: z.nativeEnum(GoalStatus).optional(),
});

export const listGoalsQuerySchema = z.object({
  spaceId: z.string().uuid(),
  status: z.nativeEnum(GoalStatus).optional(),
});

export const linkGoalConceptSchema = z.object({ conceptId: z.string().uuid() });
export const linkGoalProjectSchema = z.object({ projectId: z.string().uuid() });

import { ProjectConceptRole, ProjectStatus } from '@prisma/client';
import { z } from 'zod';

export const createProjectSchema = z.object({
  spaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(4000).optional(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.idea),
  nextStep: z.string().max(500).optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(4000).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  nextStep: z.string().max(500).nullable().optional(),
});

export const linkProjectConceptSchema = z.object({
  conceptId: z.string().uuid(),
  role: z.nativeEnum(ProjectConceptRole).default(ProjectConceptRole.uses),
});

export const listProjectsQuerySchema = z.object({
  spaceId: z.string().uuid(),
  status: z.nativeEnum(ProjectStatus).optional(),
});

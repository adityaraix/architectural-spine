import { ResourceKind, ResourceStatus } from '@prisma/client';
import { z } from 'zod';

const ids = z.array(z.string().uuid()).max(50).default([]);

export const createResourceSchema = z
  .object({
    spaceId: z.string().uuid(),
    kind: z.nativeEnum(ResourceKind).default(ResourceKind.url),
    title: z.string().min(1).max(200),
    url: z.string().url().optional(),
    author: z.string().max(200).optional(),
    summary: z.string().max(20000).optional(),
    status: z.nativeEnum(ResourceStatus).default(ResourceStatus.to_explore),
    tags: z.array(z.string().min(1).max(40)).max(20).default([]),
    conceptIds: ids,
    projectIds: ids,
    goalIds: ids,
  })
  .refine((v) => v.conceptIds.length + v.projectIds.length + v.goalIds.length > 0, {
    message: 'A resource must be linked to at least one concept, project or goal',
    path: ['conceptIds'],
  });

export const updateResourceSchema = z.object({
  kind: z.nativeEnum(ResourceKind).optional(),
  title: z.string().min(1).max(200).optional(),
  url: z.string().url().nullable().optional(),
  author: z.string().max(200).nullable().optional(),
  summary: z.string().max(20000).nullable().optional(),
  status: z.nativeEnum(ResourceStatus).optional(),
  tags: z.array(z.string().min(1).max(40)).max(20).optional(),
});

export const listResourcesQuerySchema = z.object({
  spaceId: z.string().uuid(),
  status: z.nativeEnum(ResourceStatus).optional(),
  conceptId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  goalId: z.string().uuid().optional(),
});

export const linkResourceSchema = z.object({
  type: z.enum(['concept', 'project', 'goal']),
  targetId: z.string().uuid(),
});

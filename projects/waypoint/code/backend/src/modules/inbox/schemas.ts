import { ConceptKind, InboxStatus, ResourceKind } from '@prisma/client';
import { z } from 'zod';

export const captureSchema = z.object({
  body: z.string().min(1).max(4000),
  spaceId: z.string().uuid().optional(),
  url: z.string().url().optional(),
  contextType: z.string().max(40).optional(),
  contextId: z.string().uuid().optional(),
});

export const convertToConceptSchema = z.object({
  spaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  kind: z.nativeEnum(ConceptKind).default(ConceptKind.concept),
});

export const convertToNoteSchema = z.object({
  spaceId: z.string().uuid().optional(),
  title: z.string().max(200).default(''),
});

export const convertToProjectSchema = z.object({
  spaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  nextStep: z.string().max(500).optional(),
});

const linkIds = z.array(z.string().uuid()).max(50).default([]);

// Same rule as POST /resources: a resource has to help something.
export const convertToResourceSchema = z
  .object({
    spaceId: z.string().uuid(),
    title: z.string().min(1).max(200),
    kind: z.nativeEnum(ResourceKind).default(ResourceKind.url),
    conceptIds: linkIds,
    projectIds: linkIds,
    goalIds: linkIds,
  })
  .refine((v) => v.conceptIds.length + v.projectIds.length + v.goalIds.length > 0, {
    message: 'A resource must be linked to at least one concept, project or goal',
    path: ['conceptIds'],
  });

export const listInboxQuerySchema = z.object({
  status: z.nativeEnum(InboxStatus).default(InboxStatus.open),
});

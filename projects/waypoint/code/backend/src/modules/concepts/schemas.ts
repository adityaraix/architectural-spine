import { ConceptKind, ConceptLinkType, ConceptStatus } from '@prisma/client';
import { z } from 'zod';

export const createConceptSchema = z.object({
  spaceId: z.string().uuid(),
  title: z.string().min(1).max(200),
  kind: z.nativeEnum(ConceptKind).default(ConceptKind.concept),
  summary: z.string().max(2000).optional(),
  bodyMd: z.string().max(20000).optional(),
  status: z.nativeEnum(ConceptStatus).optional(),
  module: z.string().max(60).optional(),
});

export const updateConceptSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  kind: z.nativeEnum(ConceptKind).optional(),
  summary: z.string().max(2000).nullable().optional(),
  bodyMd: z.string().max(20000).nullable().optional(),
  status: z.nativeEnum(ConceptStatus).nullable().optional(),
  starred: z.boolean().optional(),
  module: z.string().max(60).nullable().optional(),
});

export const createLinkSchema = z.object({
  fromConceptId: z.string().uuid(),
  toConceptId: z.string().uuid(),
  type: z.nativeEnum(ConceptLinkType),
  note: z.string().max(500).optional(),
});

export const listConceptsQuerySchema = z.object({
  spaceId: z.string().uuid(),
  status: z.nativeEnum(ConceptStatus).optional(),
  kind: z.nativeEnum(ConceptKind).optional(),
});

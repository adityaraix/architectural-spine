import { z } from 'zod';

export const createCreationSchema = z.object({
  spaceId: z.string().uuid(),
  projectId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  // Free-form on purpose: comes from the domain pack's vocabulary (e.g.
  // riff, progression, loop, patch, demo, track for music) but the backend
  // never validates against a fixed set -- see IMPLEMENTATION_PLAN.md §12.
  kind: z.string().min(1).max(60),
  url: z.string().url().optional(),
  descriptionMd: z.string().max(4000).optional(),
  conceptIds: z.array(z.string().uuid()).max(20).default([]),
  metadata: z.record(z.union([z.string().max(500), z.number(), z.boolean()])).default({}),
});

export const updateCreationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  kind: z.string().min(1).max(60).optional(),
  url: z.string().url().nullable().optional(),
  descriptionMd: z.string().max(4000).nullable().optional(),
});

export const listCreationsQuerySchema = z.object({
  spaceId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
});

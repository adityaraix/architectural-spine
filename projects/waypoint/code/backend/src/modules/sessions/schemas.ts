import { Feeling, SessionKind } from '@prisma/client';
import { z } from 'zod';

export const logSessionSchema = z.object({
  spaceId: z.string().uuid(),
  kind: z.nativeEnum(SessionKind),
  activityId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  minutes: z.number().int().min(1).max(600),
  feeling: z.nativeEnum(Feeling).optional(),
  note: z.string().max(2000).optional(),
  occurredAt: z.string().datetime().optional(),
  conceptIds: z.array(z.string().uuid()).max(20).default([]),
  // Domain-specific stats (distance/pace, pages, etc.) -- see the space's
  // settings.sessionFields for which keys make sense here.
  metadata: z.record(z.union([z.string().max(500), z.number(), z.boolean()])).default({}),
});

export const activityQuerySchema = z.object({
  spaceId: z.string().uuid().optional(),
  days: z.coerce.number().int().min(7).max(400).default(182),
});

export const listSessionsQuerySchema = z.object({
  spaceId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  conceptId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().datetime().optional(),
});

// A session can't be dated further than a day ahead (time zones), so a typo in
// the year can't push "last engaged" into the future and silence review prompts.
const notTooFarAhead = (v: string) => new Date(v).getTime() < Date.now() + 24 * 60 * 60 * 1000;

export const updateSessionSchema = z
  .object({
    kind: z.nativeEnum(SessionKind).optional(),
    minutes: z.number().int().min(1).max(600).optional(),
    feeling: z.nativeEnum(Feeling).nullable().optional(),
    note: z.string().max(2000).nullable().optional(),
    occurredAt: z.string().datetime().refine(notTooFarAhead, 'A session cannot be in the future').optional(),
    conceptIds: z.array(z.string().uuid()).max(20).optional(),
    metadata: z.record(z.union([z.string().max(500), z.number(), z.boolean()])).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to change' });

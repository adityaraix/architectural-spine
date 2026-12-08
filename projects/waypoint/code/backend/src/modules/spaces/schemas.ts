import { z } from 'zod';
import { learnerProfileSchema } from './profile';

// What a space's sessions should ask for beyond the fixed minutes/feeling --
// e.g. distance + pace for running, pages for reading. Stored in
// space.settings.sessionFields and read by the session-logging form.
export const sessionFieldSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[a-z][a-z0-9_]*$/, 'Use lowercase letters, numbers and underscores, starting with a letter'),
  label: z.string().min(1).max(60),
  type: z.enum(['number', 'text']),
});

export type SessionField = z.infer<typeof sessionFieldSchema>;

export const createSpaceSchema = z.object({
  name: z.string().min(1).max(100),
  domainKey: z.string().min(1).max(60).default('general'),
  sessionFields: z.array(sessionFieldSchema).max(10).default([]),
  /** A few facts about the learner (goal, level, why, style, time). All optional. */
  profile: learnerProfileSchema.optional(),
  /** Make this the space the app opens on. The first space is always the default. */
  makeDefault: z.boolean().default(false),
});

export const updateSpaceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  domainKey: z.string().min(1).max(60).optional(),
  sessionFields: z.array(sessionFieldSchema).max(10).optional(),
  /** Replace the learner profile, or send null to clear it. */
  profile: learnerProfileSchema.nullable().optional(),
});

export const deleteSpaceSchema = z.object({ confirmName: z.string().min(1).max(100) });

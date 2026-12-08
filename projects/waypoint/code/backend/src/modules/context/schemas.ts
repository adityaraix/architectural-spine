import { ContextKind, ContextRefType } from '@prisma/client';
import { z } from 'zod';

const futureDate = z
  .string()
  .datetime()
  .refine((v) => new Date(v).getTime() > Date.now(), 'Must be in the future')
  .refine((v) => new Date(v).getTime() < Date.now() + 366 * 24 * 60 * 60 * 1000, 'Must be within a year');

export const createContextSchema = z
  .object({
    spaceId: z.string().uuid(),
    kind: z.nativeEnum(ContextKind),
    text: z.string().trim().max(200).default(''),
    refType: z.nativeEnum(ContextRefType).optional(),
    refId: z.string().uuid().optional(),
    expiresAt: futureDate.optional(),
  })
  .refine((v) => (v.refType === undefined) === (v.refId === undefined), { message: 'refType and refId go together' })
  .refine((v) => v.text.length > 0 || v.refId !== undefined, { message: 'Say what it is, or pick a concept or project' });

export const updateContextSchema = z.object({
  text: z.string().trim().min(1).max(200).optional(),
  expiresAt: futureDate.optional(),
});

export const listContextQuerySchema = z.object({
  spaceId: z.string().uuid(),
  history: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

export const clearContextSchema = z.object({ spaceId: z.string().uuid() });

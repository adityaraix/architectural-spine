import { NoteKind } from '@prisma/client';
import { z } from 'zod';

/**
 * Where a note was written, so the side-notes panel can show the notes for the
 * page you are on: `page:today`, `page:goals`, or `page:concept` with the
 * concept's id. Only this namespace can be set by a client; the other origins
 * ("inbox_item", "proposal") are written by the server and cannot be forged.
 */
const pageOrigin = z.string().regex(/^page:[a-z-]{1,30}$/, 'Not a page origin');

export const createNoteSchema = z.object({
  spaceId: z.string().uuid().optional(),
  kind: z.nativeEnum(NoteKind).default(NoteKind.note),
  title: z.string().max(200).default(''),
  bodyMd: z.string().max(200000).default(''),
  tags: z.array(z.string().min(1).max(40)).max(20).default([]),
  originType: pageOrigin.optional(),
  originId: z.string().uuid().optional(),
}).refine((v) => v.originId === undefined || v.originType !== undefined, { message: 'originId needs an originType', path: ['originId'] });

export const updateNoteSchema = z.object({
  title: z.string().max(200).optional(),
  bodyMd: z.string().max(200000).optional(),
  tags: z.array(z.string().min(1).max(40)).max(20).optional(),
  pinned: z.boolean().optional(),
});

export const listNotesQuerySchema = z.object({
  spaceId: z.string().uuid().optional(),
  // z.coerce.boolean() would turn the string "false" into true.
  pinned: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  archived: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  tag: z.string().max(40).optional(),
  kind: z.nativeEnum(NoteKind).optional(),
  q: z.string().max(200).optional(),
  originType: pageOrigin.optional(),
  originId: z.string().uuid().optional(),
});

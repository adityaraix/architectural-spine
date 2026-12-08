import { LlmProviderKind } from '@prisma/client';
import { z } from 'zod';
import { mapNodeSchema, MAX_NODES } from '../../ai/tasks/starter-map';
import { MAX_HISTORY_TURNS, MAX_TURN_CHARS } from '../../ai/tasks/companion';
import { linkSuggestionSchema, MAX_LINK_SUGGESTIONS } from '../../ai/tasks/suggest-links';

const baseUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) URL');

export const createProviderSchema = z.object({
  kind: z.nativeEnum(LlmProviderKind),
  label: z.string().min(1).max(60),
  baseUrl: baseUrl.optional(),
  model: z.string().min(1).max(120),
  apiKey: z.string().min(1).max(500).optional(),
  enabled: z.boolean().default(true),
});

export const updateProviderSchema = z.object({
  label: z.string().min(1).max(60).optional(),
  baseUrl: baseUrl.nullable().optional(),
  model: z.string().min(1).max(120).optional(),
  apiKey: z.string().min(1).max(500).optional(),
  clearKey: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export const draftProviderSchema = z.object({
  kind: z.nativeEnum(LlmProviderKind),
  baseUrl: baseUrl.nullable().optional(),
  model: z.string().trim().min(1).max(120),
  apiKey: z.string().trim().min(1).max(500).optional(),
  providerId: z.string().uuid().optional(),
});

export const draftModelsSchema = draftProviderSchema.omit({ model: true });

export const reorderSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(50) });

/**
 * Manual mode: no provider is called. "prompt" asks for the text to paste into
 * any chatbot; "reply" submits what the chatbot answered.
 */
export const manualSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('prompt') }),
  z.object({ mode: z.literal('reply'), reply: z.string().trim().min(2).max(60_000) }),
]);

export const proposeStarterMapSchema = z.object({
  manual: manualSchema.optional(),
  spaceId: z.string().uuid(),
  description: z.string().trim().min(3).max(2000),
  known: z.string().trim().max(2000).optional(),
  interests: z.string().trim().max(1000).optional(),
});

export const applyStarterMapSchema = z.object({ nodes: z.array(mapNodeSchema).min(1).max(MAX_NODES) });

export const listProposalsQuerySchema = z.object({
  spaceId: z.string().uuid(),
  status: z.enum(['pending', 'applied', 'rejected', 'undone']).optional(),
});

export const applyLinksSchema = z.object({ links: z.array(linkSuggestionSchema).min(1).max(MAX_LINK_SUGGESTIONS) });

export const extractConceptsSchema = z
  .object({
    manual: manualSchema.optional(),
    spaceId: z.string().uuid(),
    inboxItemId: z.string().uuid().optional(),
    noteId: z.string().uuid().optional(),
    fileId: z.string().uuid().optional(),
    url: z
      .string()
      .trim()
      .url()
      .max(2000)
      .refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) address')
      .optional(),
    text: z.string().trim().min(20).max(20_000).optional(),
  })
  .refine((v) => [v.inboxItemId, v.noteId, v.fileId, v.url, v.text].filter((x) => x !== undefined).length === 1, {
    message: 'Give exactly one of inboxItemId, noteId, fileId, url or text',
  });

export const suggestLinksRequestSchema = z.object({ spaceId: z.string().uuid(), manual: manualSchema.optional() });

export const assistSchema = z.object({
  action: z.enum(['summary', 'rewrite', 'questions', 'reflection']),
  noteId: z.string().uuid(),
  style: z.enum(['clearer', 'shorter', 'expand']).default('clearer'),
  manual: manualSchema.optional(),
});

export const companionSchema = z.object({
  spaceId: z.string().uuid(),
  message: z.string().trim().min(1).max(MAX_TURN_CHARS),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(MAX_TURN_CHARS) })).max(MAX_HISTORY_TURNS).default([]),
  manual: manualSchema.optional(),
});

export const conceptHelpSchema = z.object({
  action: z.enum(['explain', 'simplify', 'example', 'diagram', 'practice', 'lesson']),
  conceptId: z.string().uuid(),
  /** Teach from this saved resource instead of from general knowledge (lessons only). */
  resourceId: z.string().uuid().optional(),
  /** Ask again even though a saved answer exists. */
  fresh: z.boolean().optional(),
  manual: manualSchema.optional(),
});

export const conceptSavedQuerySchema = z.object({
  conceptId: z.string().uuid(),
  resourceId: z.string().uuid().optional(),
  action: z.enum(['explain', 'simplify', 'example', 'diagram', 'practice', 'lesson']),
});

export const briefRequestSchema = z.object({
  conceptId: z.string().uuid(),
  fresh: z.boolean().optional(),
  manual: manualSchema.optional(),
});

export const coachRequestSchema = z.object({
  spaceId: z.string().uuid(),
  fresh: z.boolean().optional(),
  manual: manualSchema.optional(),
});

export const coachQuerySchema = z.object({ spaceId: z.string().uuid() });

export const expandConceptSchema = z.object({
  conceptId: z.string().uuid(),
  manual: manualSchema.optional(),
});

export const logSettingsSchema = z.object({ keep: z.boolean() });
export const logListQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(50) });
export const logIdSchema = z.object({ id: z.string().uuid() });

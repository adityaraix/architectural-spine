import { FeedbackReason, Feeling } from '@prisma/client';
import { z } from 'zod';

export const completeActivitySchema = z.object({
  minutes: z.number().int().min(1).max(600),
  feeling: z.nativeEnum(Feeling).optional(),
  note: z.string().max(2000).optional(),
  metadata: z.record(z.union([z.string().max(500), z.number(), z.boolean()])).default({}),
});

/** Why a suggestion was set aside. Both parts are optional: it is a tap, not a form. */
export const feedbackSchema = z.object({
  reason: z.nativeEnum(FeedbackReason).optional(),
  note: z.string().trim().max(300).optional(),
});

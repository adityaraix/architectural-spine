import { Intent } from '@prisma/client';
import { z } from 'zod';

export const getTodayQuerySchema = z.object({
  spaceId: z.string().uuid(),
  intent: z.nativeEnum(Intent).default(Intent.for_you),
  minutes: z.coerce.number().int().min(5).max(480).optional(),
});

import type { FastifyInstance } from 'fastify';
import { Theme } from '@prisma/client';
import { z } from 'zod';
import { db } from '../../db/client';
import { requireUser } from '../../auth/plugin';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(80).optional(),
  timezone: z.string().min(1).max(80).optional(),
  dailyMinutes: z.number().int().min(5).max(480).optional(),
  theme: z.nativeEnum(Theme).optional(),
  defaultSpaceId: z.string().uuid().optional(),
});

export async function profileRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/profile', async (request, reply) => {
    const profile = await db.profile.findUnique({ where: { userId: request.userId! } });
    if (!profile) throw new NotFoundError('Profile');
    return reply.send(profile);
  });

  app.patch('/profile', async (request, reply) => {
    const parsed = updateProfileSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid profile update', parsed.error.flatten());

    // The space the app opens on must be one of the user's own.
    if (parsed.data.defaultSpaceId) await assertSpaceOwned(request.userId!, parsed.data.defaultSpaceId);

    try {
      const updated = await db.profile.update({
        where: { userId: request.userId! },
        data: parsed.data,
      });
      return reply.send(updated);
    } catch {
      throw new NotFoundError('Profile');
    }
  });
}

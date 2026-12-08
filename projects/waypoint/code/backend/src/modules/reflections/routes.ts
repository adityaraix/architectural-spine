import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../../auth/plugin';
import { db } from '../../db/client';
import { ValidationError } from '../../lib/errors';
import { reflectionPromptsFor } from '../../packs/reflection';
import { assertSpaceOwned } from '../spaces/service';

const query = z.object({ spaceId: z.string().uuid() });

export async function reflectionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  /** This week's prompts, plus whether a reflection has already been written in the last 7 days. */
  app.get('/reflections/prompts', async (request, reply) => {
    const parsed = query.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const userId = request.userId!;
    await assertSpaceOwned(userId, parsed.data.spaceId);

    const [space, recent] = await Promise.all([
      db.space.findFirstOrThrow({ where: { id: parsed.data.spaceId, userId }, select: { domainKey: true } }),
      db.note.count({
        where: { userId, spaceId: parsed.data.spaceId, kind: 'reflection', archivedAt: null, createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } },
      }),
    ]);
    return reply.send({ prompts: reflectionPromptsFor(space.domainKey), writtenThisWeek: recent > 0 });
  });
}

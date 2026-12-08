import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { computeDigest } from './service';

const querySchema = z.object({ spaceId: z.string().uuid() });

export async function digestRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/digest', async (request, reply) => {
    const parsed = querySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    await assertSpaceOwned(request.userId!, parsed.data.spaceId);
    return reply.send(await computeDigest(request.userId!, parsed.data.spaceId));
  });
}

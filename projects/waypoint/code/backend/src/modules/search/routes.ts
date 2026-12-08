import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { searchQuerySchema } from './schemas';
import * as service from './service';

export async function searchRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/search', async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const results = await service.search(request.userId!, parsed.data.q, parsed.data.spaceId);
    return reply.send(results);
  });
}

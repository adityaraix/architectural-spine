import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { activityQuerySchema, listSessionsQuerySchema, logSessionSchema, updateSessionSchema } from './schemas';
import * as service from './service';

export async function sessionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/sessions', async (request, reply) => {
    const parsed = listSessionsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const rows = await service.listSessions(request.userId!, parsed.data);
    return reply.send(rows);
  });

  app.get('/sessions/activity', async (request, reply) => {
    const parsed = activityQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return reply.send(await service.activitySince(request.userId!, parsed.data));
  });

  app.post('/sessions', async (request, reply) => {
    const parsed = logSessionSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid session', parsed.error.flatten());
    const session = await service.logSession({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(session);
  });

  app.patch('/sessions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateSessionSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    return reply.send(await service.updateSession(request.userId!, id, parsed.data));
  });

  app.delete('/sessions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteSession(request.userId!, id);
    return reply.code(204).send();
  });
}

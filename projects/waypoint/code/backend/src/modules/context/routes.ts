import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { clearContextSchema, createContextSchema, listContextQuerySchema, updateContextSchema } from './schemas';
import * as service from './service';

export async function contextRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/context', async (request, reply) => {
    const parsed = listContextQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const { spaceId, history } = parsed.data;
    await assertSpaceOwned(request.userId!, spaceId);
    return reply.send({
      active: await service.listActive(request.userId!, spaceId),
      history: history ? await service.listHistory(request.userId!, spaceId) : [],
    });
  });

  app.post('/context', async (request, reply) => {
    const parsed = createContextSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid context item', parsed.error.flatten());
    return reply.code(201).send(await service.createContextItem({ userId: request.userId!, ...parsed.data }));
  });

  // Registered before /:id so "clear" isn't read as an id.
  app.post('/context/clear', async (request, reply) => {
    const parsed = clearContextSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    return reply.send(await service.clearAll(request.userId!, parsed.data.spaceId));
  });

  app.patch('/context/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateContextSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    return reply.send(await service.updateContextItem(request.userId!, id, parsed.data));
  });

  app.delete('/context/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.clearContextItem(request.userId!, id);
    return reply.code(204).send();
  });

  app.post('/context/:id/convert-to-concept', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.code(201).send(await service.convertToConcept(request.userId!, id));
  });
}

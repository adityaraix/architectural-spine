import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { createCreationSchema, listCreationsQuerySchema, updateCreationSchema } from './schemas';
import * as service from './service';

export async function creationRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/creations', async (request, reply) => {
    const parsed = listCreationsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const rows = await service.listCreations(request.userId!, parsed.data);
    return reply.send(rows);
  });

  app.post('/creations', async (request, reply) => {
    const parsed = createCreationSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid creation', parsed.error.flatten());
    const creation = await service.createCreation({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(creation);
  });

  app.get('/creations/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const creation = await service.getCreationOrThrow(request.userId!, id);
    return reply.send(creation);
  });

  app.patch('/creations/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateCreationSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    const updated = await service.updateCreation(request.userId!, id, parsed.data);
    return reply.send(updated);
  });

  app.delete('/creations/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteCreation(request.userId!, id);
    return reply.code(204).send();
  });
}

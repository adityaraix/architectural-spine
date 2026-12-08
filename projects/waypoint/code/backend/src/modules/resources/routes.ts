import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import {
  createResourceSchema,
  linkResourceSchema,
  listResourcesQuerySchema,
  updateResourceSchema,
} from './schemas';
import * as service from './service';

export async function resourceRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/resources', async (request, reply) => {
    const parsed = listResourcesQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const { spaceId, ...filters } = parsed.data;
    return reply.send(await service.listResources(request.userId!, spaceId, filters));
  });

  app.post('/resources', async (request, reply) => {
    const parsed = createResourceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid resource', parsed.error.flatten());
    return reply.code(201).send(await service.createResource({ userId: request.userId!, ...parsed.data }));
  });

  app.get('/resources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await service.getResourceOrThrow(request.userId!, id));
  });

  app.patch('/resources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateResourceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    return reply.send(await service.updateResource(request.userId!, id, parsed.data));
  });

  app.delete('/resources/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteResource(request.userId!, id);
    return reply.code(204).send();
  });

  app.post('/resources/:id/links', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = linkResourceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    return reply.code(201).send(await service.linkResource(request.userId!, id, parsed.data.type, parsed.data.targetId));
  });

  app.delete('/resources/:id/links/:type/:targetId', async (request, reply) => {
    const { id, type, targetId } = request.params as { id: string; type: string; targetId: string };
    const parsed = linkResourceSchema.safeParse({ type, targetId });
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    return reply.send(await service.unlinkResource(request.userId!, id, parsed.data.type, parsed.data.targetId));
  });
}

import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { createSpaceSchema, deleteSpaceSchema, updateSpaceSchema } from './schemas';
import * as service from './service';

// Any domain (music, running, reading, a soft skill) can be a space, and a user can have
// several. The profile remembers which one the app opens on.
export async function spaceRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/spaces', async (request, reply) => {
    const rows = await service.listSpaces(request.userId!);
    return reply.send(rows);
  });

  app.get('/spaces/summary', async (request, reply) => {
    return reply.send(await service.summariseSpaces(request.userId!));
  });

  app.post('/spaces', async (request, reply) => {
    const parsed = createSpaceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid space', parsed.error.flatten());
    const space = await service.createSpace({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(space);
  });

  app.patch('/spaces/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateSpaceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    const space = await service.updateSpace(request.userId!, id, parsed.data);
    return reply.send(space);
  });

  app.delete('/spaces/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = deleteSpaceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Type the space name to confirm', parsed.error.flatten());
    return reply.send(await service.deleteSpace(request.userId!, id, parsed.data.confirmName));
  });
}

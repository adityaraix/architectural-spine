import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import {
  captureSchema,
  convertToConceptSchema,
  convertToNoteSchema,
  convertToProjectSchema,
  convertToResourceSchema,
  listInboxQuerySchema,
} from './schemas';
import * as service from './service';

export async function inboxRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.post('/inbox', async (request, reply) => {
    const parsed = captureSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid capture', parsed.error.flatten());
    const item = await service.capture({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(item);
  });

  app.get('/inbox', async (request, reply) => {
    const parsed = listInboxQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const items = await service.listInbox(request.userId!, parsed.data.status);
    return reply.send(items);
  });

  app.post('/inbox/:id/convert-to-concept', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = convertToConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid conversion', parsed.error.flatten());
    const concept = await service.convertToConcept(request.userId!, id, parsed.data);
    return reply.code(201).send(concept);
  });

  app.post('/inbox/:id/convert-to-note', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = convertToNoteSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid conversion', parsed.error.flatten());
    const note = await service.convertToNote(request.userId!, id, parsed.data);
    return reply.code(201).send(note);
  });

  app.post('/inbox/:id/convert-to-resource', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = convertToResourceSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid conversion', parsed.error.flatten());
    const resource = await service.convertToResource(request.userId!, id, parsed.data);
    return reply.code(201).send(resource);
  });

  app.post('/inbox/:id/convert-to-project', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = convertToProjectSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid conversion', parsed.error.flatten());
    const project = await service.convertToProject(request.userId!, id, parsed.data);
    return reply.code(201).send(project);
  });

  app.post('/inbox/:id/archive', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.archiveInboxItem(request.userId!, id);
    return reply.code(204).send();
  });

  app.delete('/inbox/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteInboxItem(request.userId!, id);
    return reply.code(204).send();
  });
}

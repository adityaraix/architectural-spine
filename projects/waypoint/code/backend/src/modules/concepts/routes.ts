import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { createConceptSchema, createLinkSchema, listConceptsQuerySchema, updateConceptSchema } from './schemas';
import * as service from './service';
import { listNotesMentioning } from '../notes/service';

export async function conceptRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/concepts', async (request, reply) => {
    const parsed = listConceptsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const { spaceId, status, kind } = parsed.data;
    const rows = await service.listConcepts(request.userId!, spaceId, { status, kind });
    return reply.send(rows);
  });

  app.post('/concepts', async (request, reply) => {
    const parsed = createConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid concept', parsed.error.flatten());
    const concept = await service.createConcept({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(concept);
  });

  app.get('/concepts/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const concept = await service.getConceptOrThrow(request.userId!, id);
    const neighbourhood = await service.getConceptNeighbourhood(request.userId!, id);
    const mentionedIn = await listNotesMentioning(request.userId!, concept);
    const workspace = await service.getConceptWorkspace(request.userId!, concept);
    return reply.send({ ...concept, ...neighbourhood, mentionedIn, ...workspace });
  });

  app.patch('/concepts/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    const updated = await service.updateConcept(request.userId!, id, parsed.data);
    return reply.send(updated);
  });

  app.post('/concepts/:id/dismiss-status-nudge', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.dismissStatusNudge(request.userId!, id);
    return reply.code(204).send();
  });

  app.delete('/concepts/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteConcept(request.userId!, id);
    return reply.code(204).send();
  });

  app.get('/concept-links', async (request, reply) => {
    const parsed = z.object({ spaceId: z.string().uuid() }).safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return reply.send(await service.listLinks(request.userId!, parsed.data.spaceId));
  });

  app.post('/concept-links', async (request, reply) => {
    const parsed = createLinkSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    const link = await service.createLink({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(link);
  });

  app.delete('/concept-links/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteLink(request.userId!, id);
    return reply.code(204).send();
  });
}

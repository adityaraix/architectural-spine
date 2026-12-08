import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { createNoteSchema, listNotesQuerySchema, updateNoteSchema } from './schemas';
import * as service from './service';

export async function noteRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/notes', async (request, reply) => {
    const parsed = listNotesQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const rows = await service.listNotes(request.userId!, parsed.data);
    return reply.send(rows);
  });

  app.post('/notes', async (request, reply) => {
    const parsed = createNoteSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid note', parsed.error.flatten());
    const note = await service.createNote({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(note);
  });

  app.get('/notes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const note = await service.getNoteOrThrow(request.userId!, id);
    return reply.send(await service.withLinks(note));
  });

  app.get('/notes/:id/export', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { format } = request.query as { format?: string };
    const note = await service.getNoteOrThrow(request.userId!, id);

    const safeName = (note.title || 'untitled').trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-') || 'untitled';
    const extension = format === 'txt' ? 'txt' : 'md';

    reply.header('Content-Type', extension === 'txt' ? 'text/plain; charset=utf-8' : 'text/markdown; charset=utf-8');
    reply.header('Content-Disposition', `attachment; filename="${safeName}.${extension}"`);
    return reply.send(note.bodyMd);
  });

  app.patch('/notes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateNoteSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    const updated = await service.updateNote(request.userId!, id, parsed.data);
    return reply.send(updated);
  });

  app.post('/notes/:id/archive', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.archiveNote(request.userId!, id);
    return reply.code(204).send();
  });

  app.delete('/notes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteNote(request.userId!, id);
    return reply.code(204).send();
  });
}

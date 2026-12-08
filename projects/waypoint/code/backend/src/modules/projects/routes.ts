import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { createProjectSchema, linkProjectConceptSchema, listProjectsQuerySchema, updateProjectSchema } from './schemas';
import * as service from './service';

export async function projectRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/projects', async (request, reply) => {
    const parsed = listProjectsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const rows = await service.listProjects(request.userId!, parsed.data.spaceId, parsed.data.status);
    return reply.send(rows);
  });

  app.post('/projects', async (request, reply) => {
    const parsed = createProjectSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid project', parsed.error.flatten());
    const project = await service.createProject({ userId: request.userId!, ...parsed.data });
    return reply.code(201).send(project);
  });

  app.get('/projects/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const project = await service.getProjectOrThrow(request.userId!, id);
    return reply.send(project);
  });

  app.patch('/projects/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateProjectSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    const updated = await service.updateProject(request.userId!, id, parsed.data);
    return reply.send(updated);
  });

  app.delete('/projects/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteProject(request.userId!, id);
    return reply.code(204).send();
  });

  app.post('/projects/:id/concepts', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = linkProjectConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    const link = await service.linkProjectConcept(request.userId!, id, parsed.data.conceptId, parsed.data.role);
    return reply.code(201).send(link);
  });

  app.delete('/projects/:id/concepts/:conceptId', async (request, reply) => {
    const { id, conceptId } = request.params as { id: string; conceptId: string };
    await service.unlinkProjectConcept(request.userId!, id, conceptId);
    return reply.code(204).send();
  });
}

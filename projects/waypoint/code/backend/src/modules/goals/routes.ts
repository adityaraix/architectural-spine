import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import {
  createGoalSchema,
  linkGoalConceptSchema,
  linkGoalProjectSchema,
  listGoalsQuerySchema,
  updateGoalSchema,
} from './schemas';
import * as service from './service';

export async function goalRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/goals', async (request, reply) => {
    const parsed = listGoalsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return reply.send(await service.listGoals(request.userId!, parsed.data.spaceId, parsed.data.status));
  });

  app.post('/goals', async (request, reply) => {
    const parsed = createGoalSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid goal', parsed.error.flatten());
    return reply.code(201).send(await service.createGoal({ userId: request.userId!, ...parsed.data }));
  });

  app.get('/goals/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await service.getGoalOrThrow(request.userId!, id));
  });

  app.patch('/goals/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateGoalSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    return reply.send(await service.updateGoal(request.userId!, id, parsed.data));
  });

  app.delete('/goals/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteGoal(request.userId!, id);
    return reply.code(204).send();
  });

  app.post('/goals/:id/concepts', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = linkGoalConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    return reply.code(201).send(await service.linkGoalConcept(request.userId!, id, parsed.data.conceptId));
  });

  app.delete('/goals/:id/concepts/:conceptId', async (request, reply) => {
    const { id, conceptId } = request.params as { id: string; conceptId: string };
    await service.unlinkGoalConcept(request.userId!, id, conceptId);
    return reply.code(204).send();
  });

  app.post('/goals/:id/projects', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = linkGoalProjectSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid link', parsed.error.flatten());
    return reply.code(201).send(await service.linkGoalProject(request.userId!, id, parsed.data.projectId));
  });

  app.delete('/goals/:id/projects/:projectId', async (request, reply) => {
    const { id, projectId } = request.params as { id: string; projectId: string };
    await service.unlinkGoalProject(request.userId!, id, projectId);
    return reply.code(204).send();
  });
}

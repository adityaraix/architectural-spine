import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { completeActivitySchema, feedbackSchema } from './schemas';
import * as service from './service';

export async function activityRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.post('/activities/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = completeActivitySchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid session log', parsed.error.flatten());
    const result = await service.completeActivity(request.userId!, id, parsed.data);
    return reply.send(result);
  });

  app.post('/activities/:id/skip', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = feedbackSchema.safeParse(request.body ?? {});
    if (!parsed.success) throw new ValidationError('Invalid feedback', parsed.error.flatten());
    const activity = await service.skipActivity(request.userId!, id, parsed.data);
    return reply.send(activity);
  });

  app.post('/activities/:id/dismiss', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = feedbackSchema.safeParse(request.body ?? {});
    if (!parsed.success) throw new ValidationError('Invalid feedback', parsed.error.flatten());
    const activity = await service.dismissActivity(request.userId!, id, parsed.data);
    return reply.send(activity);
  });

  app.post('/activities/:id/feedback', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = feedbackSchema.safeParse(request.body ?? {});
    if (!parsed.success) throw new ValidationError('Invalid feedback', parsed.error.flatten());
    return reply.send(await service.giveFeedback(request.userId!, id, parsed.data));
  });

  app.post('/activities/:id/restore', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await service.restoreActivity(request.userId!, id));
  });
}

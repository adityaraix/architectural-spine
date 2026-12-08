import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { env } from '../../env';
import { ValidationError } from '../../lib/errors';
import { deleteAccountSchema } from './schemas';
import * as service from './service';

export async function accountRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.delete('/account', async (request, reply) => {
    const parsed = deleteAccountSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Password is required', parsed.error.flatten());

    await service.deleteAccount(request.userId!, parsed.data.password);

    reply.clearCookie(env.SESSION_COOKIE_NAME, { path: '/' });
    return reply.code(204).send();
  });
}

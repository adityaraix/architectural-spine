import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { getSessionByToken } from './session';
import { env } from '../env';
import { UnauthorizedError } from '../lib/errors';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string | null;
  }
}

/**
 * Reads the session cookie (if any) on every request and attaches the
 * resolved userId to the request. Routes that need a signed-in user still
 * must apply the `requireUser` preHandler explicitly -- this plugin only
 * resolves identity, it never blocks a request by itself.
 */
export const authPlugin = fp(async (app: FastifyInstance) => {
  app.decorateRequest('userId', null);

  app.addHook('onRequest', async (request: FastifyRequest) => {
    const token = request.cookies[env.SESSION_COOKIE_NAME];
    if (!token) {
      request.userId = null;
      return;
    }
    const session = await getSessionByToken(token);
    request.userId = session?.userId ?? null;
  });
});

// Must be `async` (or otherwise return a promise): Fastify's hook runner
// calls preHandlers as `fn(request, reply, next)` and only advances the
// chain when the return value is thenable or `next` is invoked explicitly.
// A plain synchronous function that does neither stalls the request forever
// instead of erroring, which is what makes this easy to get wrong silently.
export async function requireUser(request: FastifyRequest): Promise<void> {
  if (!request.userId) {
    throw new UnauthorizedError();
  }
}

import cookie from '@fastify/cookie';
import compress from '@fastify/compress';
import cors from '@fastify/cors';
import etag from '@fastify/etag';
import Fastify, { type FastifyError } from 'fastify';
import { env } from './env';
import { AppError, RateLimitedError } from './lib/errors';
import { createAuthLimits } from './auth/limits';
import { authPlugin } from './auth/plugin';
import { authRoutes } from './auth/routes';
import { profileRoutes } from './modules/profile/routes';
import { spaceRoutes } from './modules/spaces/routes';
import { conceptRoutes } from './modules/concepts/routes';
import { noteRoutes } from './modules/notes/routes';
import { inboxRoutes } from './modules/inbox/routes';
import { projectRoutes } from './modules/projects/routes';
import { creationRoutes } from './modules/creations/routes';
import { sessionRoutes } from './modules/sessions/routes';
import { activityRoutes } from './modules/activities/routes';
import { todayRoutes } from './modules/today/routes';
import { searchRoutes } from './modules/search/routes';
import { exportRoutes } from './modules/export/routes';
import { fileRoutes } from './modules/files/routes';
import { reflectionRoutes } from './modules/reflections/routes';
import { contextRoutes } from './modules/context/routes';
import { packRoutes } from './modules/packs/routes';
import { aiRoutes } from './modules/ai/routes';
import { digestRoutes } from './modules/digest/routes';
import { goalRoutes } from './modules/goals/routes';
import { resourceRoutes } from './modules/resources/routes';
import { accountRoutes } from './modules/account/routes';

export interface BuildAppOptions {
  /** Turn the login/signup/reset limits on or off. Defaults to on unless DISABLE_RATE_LIMIT is set (tests). */
  rateLimit?: boolean;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      redact: ['req.headers.cookie', 'req.headers.authorization'],
    },
  });

  app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });
  app.register(cookie);

  // Smaller responses over the wire (lists of topics and lessons are mostly repeated JSON keys), and a tag on each so
  // an unchanged list is answered with "304 not modified" instead of being sent again. Everything is per person, so it is
  // never cached by shared caches, only revalidated by the browser.
  app.register(compress, { threshold: 1024, encodings: ['br', 'gzip'] });
  app.register(etag);
  app.addHook('onSend', async (request, reply, payload) => {
    if (request.method === 'GET' && reply.statusCode === 200 && !reply.hasHeader('cache-control') && String(reply.getHeader('content-type') ?? '').startsWith('application/json')) {
      reply.header('cache-control', 'private, no-cache');
    }
    return payload;
  });

  // Browsers and other clients often send `Content-Type: application/json` on
  // a POST that has no body (skip, archive, undo, logout...). Treat an empty
  // body as "no payload" instead of an error; anything else must still parse.
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_request, body, done) => {
    const text = typeof body === 'string' ? body : body.toString('utf8');
    if (text.trim() === '') return done(null, undefined);
    try {
      done(null, JSON.parse(text));
    } catch {
      const error = new Error('Request body is not valid JSON') as Error & { statusCode: number };
      error.statusCode = 400;
      done(error, undefined);
    }
  });
  app.register(authPlugin);

  app.setErrorHandler((error: FastifyError | AppError, _request, reply) => {
    if (error instanceof AppError) {
      if (error instanceof RateLimitedError) reply.header('Retry-After', String(error.retryAfterSeconds));
      // Some errors carry structured detail meant for the person (e.g. what was wrong with a pasted reply).
      const details = (error as { clientDetails?: unknown }).clientDetails;
      return reply.code(error.statusCode).send({ error: error.code, message: error.message, ...(details !== undefined ? { details } : {}) });
    }

    // Fastify's own schema-validation errors carry a `validation` property.
    if (error.validation) {
      return reply.code(400).send({ error: 'validation_error', message: error.message });
    }

    // Other client errors Fastify raises itself (malformed JSON, payload too
    // large, unsupported media type) keep their real status instead of
    // being reported as a server fault.
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: 'bad_request', message: error.message });
    }

    app.log.error(error);
    return reply.code(500).send({ error: 'internal_error', message: 'Something went wrong' });
  });

  app.get('/health', async () => ({ status: 'ok' }));

  app.register(authRoutes, { limits: (options.rateLimit ?? !env.DISABLE_RATE_LIMIT) ? createAuthLimits() : null });
  app.register(profileRoutes);
  app.register(spaceRoutes);
  app.register(conceptRoutes);
  app.register(noteRoutes);
  app.register(inboxRoutes);
  app.register(projectRoutes);
  app.register(creationRoutes);
  app.register(sessionRoutes);
  app.register(activityRoutes);
  app.register(todayRoutes);
  app.register(searchRoutes);
  app.register(exportRoutes);
  app.register(fileRoutes);
  app.register(reflectionRoutes);
  app.register(contextRoutes);
  app.register(packRoutes);
  app.register(aiRoutes);
  app.register(digestRoutes);
  app.register(goalRoutes);
  app.register(resourceRoutes);
  app.register(accountRoutes);

  return app;
}

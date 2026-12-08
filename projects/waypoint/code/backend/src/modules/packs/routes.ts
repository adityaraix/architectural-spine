import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../../auth/plugin';
import { PACKS, getPack } from '../../packs';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { proposePackTemplate } from '../ai/proposals';
import { db } from '../../db/client';
import { adviseModules } from '../../packs/personalize';
import { readProfile } from '../spaces/profile';
import { assertSpaceOwned } from '../spaces/service';

const proposeSchema = z.object({
  spaceId: z.string().uuid(),
  moduleKeys: z.array(z.string().min(1).max(60)).min(1).max(20),
});

export async function packRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/packs', async (_request, reply) =>
    reply.send(
      PACKS.map((pack) => ({
        key: pack.key,
        name: pack.name,
        description: pack.description,
        creationKinds: pack.creationKinds,
        sessionFields: pack.sessionFields,
        tools: pack.tools ?? ['timer'],
        modules: pack.modules.map((m) => ({ key: m.key, name: m.name, description: m.description, concepts: m.items.length })),
      })),
    ),
  );

  // Which modules to start with, for this person: chosen from what they told us when they set the space up.
  // No AI involved, and with no profile it is simply the pack's own order.
  app.get('/packs/:key/recommend', async (request, reply) => {
    const { key } = request.params as { key: string };
    const pack = getPack(key);
    if (!pack) throw new NotFoundError('Pack');
    const parsed = z.object({ spaceId: z.string().uuid() }).safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    await assertSpaceOwned(request.userId!, parsed.data.spaceId);
    const space = await db.space.findFirstOrThrow({ where: { id: parsed.data.spaceId, userId: request.userId! }, select: { settings: true } });
    return reply.send(adviseModules(pack, readProfile(space.settings)));
  });

  app.post('/packs/:key/propose', async (request, reply) => {
    const { key } = request.params as { key: string };
    if (!getPack(key)) throw new NotFoundError('Pack');
    const parsed = proposeSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    return reply.code(201).send(await proposePackTemplate(request.userId!, key, parsed.data.spaceId, parsed.data.moduleKeys));
  });
}

import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { db } from '../../db/client';
import { ValidationError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { assist } from './assist';
import { coachInsight, savedCoachInsight } from './coach';
import { clearLogContent, getLogEntry, keepsContent, listLog, setKeepsContent } from './log';
import { conceptHelp, savedConceptHelp, topicBrief } from './concept';
import { streamConceptHelp } from './stream';
import { companionReply } from './companion';
import * as proposals from './proposals';
import {
  assistSchema,
  coachQuerySchema,
  coachRequestSchema,
  briefRequestSchema,
  logIdSchema,
  logListQuerySchema,
  logSettingsSchema,
  conceptHelpSchema,
  conceptSavedQuerySchema,
  expandConceptSchema,
  companionSchema,
  applyLinksSchema,
  applyStarterMapSchema,
  extractConceptsSchema,
  suggestLinksRequestSchema,
  createProviderSchema,
  draftModelsSchema,
  draftProviderSchema,
  listProposalsQuerySchema,
  proposeStarterMapSchema,
  reorderSchema,
  updateProviderSchema,
} from './schemas';
import * as service from './service';

export async function aiRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/ai/status', async (request, reply) => {
    const enabledProviders = await db.llmProvider.count({ where: { userId: request.userId!, enabled: true } });
    return reply.send({ keyStorage: service.keyStorageReady() ? 'ready' : 'unavailable', keySource: service.keyStorageSource(), enabledProviders });
  });

  app.get('/ai/providers', async (request, reply) => reply.send(await service.listProviders(request.userId!)));

  app.post('/ai/providers', async (request, reply) => {
    const parsed = createProviderSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid provider', parsed.error.flatten());
    return reply.code(201).send(await service.createProviderConfig(request.userId!, parsed.data));
  });

  // Try settings before saving them: catches a wrong key, model or address up front.
  app.post('/ai/providers/check', async (request, reply) => {
    const parsed = draftProviderSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid provider', parsed.error.flatten());
    return reply.send(await service.checkDraftProvider(request.userId!, parsed.data));
  });

  // Which models can this key use? Works before anything is saved.
  app.post('/ai/providers/models', async (request, reply) => {
    const parsed = draftModelsSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    return reply.send(await service.modelsForDraft(request.userId!, parsed.data));
  });

  // Registered before /:id so "reorder" isn't read as an id.
  app.post('/ai/providers/reorder', async (request, reply) => {
    const parsed = reorderSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid order', parsed.error.flatten());
    return reply.send(await service.reorderProviders(request.userId!, parsed.data.ids));
  });

  app.patch('/ai/providers/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateProviderSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid update', parsed.error.flatten());
    return reply.send(await service.updateProviderConfig(request.userId!, id, parsed.data));
  });

  app.delete('/ai/providers/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    await service.deleteProviderConfig(request.userId!, id);
    return reply.code(204).send();
  });

  app.post('/ai/providers/:id/test', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await service.testProvider(request.userId!, id));
  });

  app.post('/ai/propose/starter-map', async (request, reply) => {
    const parsed = proposeStarterMapSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await proposals.proposeStarterMap(request.userId!, parsed.data);
    return 'manualPrompt' in result ? reply.send({ manual: result.manualPrompt }) : reply.code(201).send(result);
  });

  app.post('/ai/propose/extract-concepts', async (request, reply) => {
    const parsed = extractConceptsSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await proposals.proposeExtraction(request.userId!, parsed.data);
    return 'manualPrompt' in result ? reply.send({ manual: result.manualPrompt }) : reply.code(201).send(result);
  });

  app.post('/ai/propose/suggest-links', async (request, reply) => {
    const parsed = suggestLinksRequestSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await proposals.proposeLinks(request.userId!, parsed.data.spaceId, parsed.data.manual);
    return 'manualPrompt' in result ? reply.send({ manual: result.manualPrompt }) : reply.code(201).send(result);
  });

  // Explain, simplify, give an example or suggest practice for one topic. Only that topic's bounded context is sent.
  app.post('/ai/concept', async (request, reply) => {
    const parsed = conceptHelpSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await conceptHelp(request.userId!, parsed.data);
    return reply.send('manualPrompt' in result ? { manual: result.manualPrompt } : result);
  });

  // The same help, delivered as it is written (server-sent events), so a lesson can be read before it is finished.
  // The request is checked first, so a bad one still gets an ordinary error; once the stream opens, errors arrive as an event.
  app.post('/ai/concept/stream', async (request, reply) => {
    const parsed = conceptHelpSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    if (parsed.data.manual) throw new ValidationError('Streaming is not used for pasted replies');
    return streamConceptHelp(request, reply, parsed.data);
  });

  // The AI log: the exact prompt and reply of each call, kept only if the person turned it on, so they can compare models.
  app.get('/ai/log', async (request, reply) => {
    const parsed = logListQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const userId = request.userId!;
    return reply.send({ keep: await keepsContent(userId), runs: await listLog(userId, parsed.data.limit) });
  });

  app.put('/ai/log/settings', async (request, reply) => {
    const parsed = logSettingsSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    return reply.send(await setKeepsContent(request.userId!, parsed.data.keep));
  });

  app.delete('/ai/log', async (request, reply) => reply.send(await clearLogContent(request.userId!)));

  app.get('/ai/log/:id', async (request, reply) => {
    const parsed = logIdSchema.safeParse(request.params);
    if (!parsed.success) throw new ValidationError('Invalid id', parsed.error.flatten());
    return reply.send(await getLogEntry(request.userId!, parsed.data.id));
  });

  // The definition and key facts a topic carries. Written once and kept on the topic; `fresh` writes them again.
  app.post('/ai/brief', async (request, reply) => {
    const parsed = briefRequestSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await topicBrief(request.userId!, parsed.data);
    return reply.send('manualPrompt' in result ? { manual: result.manualPrompt } : result);
  });

  // A saved answer for a topic (for example its lesson), if one exists. Never calls the AI.
  app.get('/ai/concept/saved', async (request, reply) => {
    const parsed = conceptSavedQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return reply.send((await savedConceptHelp(request.userId!, parsed.data.conceptId, parsed.data.action, parsed.data.resourceId)) ?? { result: null });
  });

  // Today's saved coach insight for a space, if it was already asked for. Never calls the AI.
  app.get('/ai/coach', async (request, reply) => {
    const parsed = coachQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return reply.send((await savedCoachInsight(request.userId!, parsed.data.spaceId)) ?? { insight: null });
  });

  // A short written judgement of the last week, from the person's own log. One per space per day is kept.
  app.post('/ai/coach', async (request, reply) => {
    const parsed = coachRequestSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await coachInsight(request.userId!, parsed.data);
    return reply.send('manualPrompt' in result ? { manual: result.manualPrompt } : result);
  });

  // Break one topic into smaller topics, as a proposal to review.
  app.post('/ai/propose/expand', async (request, reply) => {
    const parsed = expandConceptSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await proposals.proposeExpansion(request.userId!, parsed.data);
    return 'manualPrompt' in result ? reply.send({ manual: result.manualPrompt }) : reply.code(201).send(result);
  });

  app.post('/ai/companion', async (request, reply) => {
    const parsed = companionSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid message', parsed.error.flatten());
    const result = await companionReply(request.userId!, parsed.data);
    return reply.send('manualPrompt' in result ? { manual: result.manualPrompt } : result);
  });

  app.post('/ai/assist', async (request, reply) => {
    const parsed = assistSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid request', parsed.error.flatten());
    const result = await assist(request.userId!, parsed.data);
    return reply.send('manualPrompt' in result ? { manual: result.manualPrompt } : result);
  });

  app.get('/ai/proposals', async (request, reply) => {
    const parsed = listProposalsQuerySchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    await assertSpaceOwned(request.userId!, parsed.data.spaceId);
    return reply.send(await proposals.listProposals(request.userId!, parsed.data.spaceId, parsed.data.status));
  });

  app.get('/ai/proposals/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await proposals.getProposal(request.userId!, id));
  });

  app.post('/ai/proposals/:id/apply', async (request, reply) => {
    const { id } = request.params as { id: string };
    const proposal = await proposals.getProposal(request.userId!, id);
    if (proposal.task === 'suggest_links') {
      const parsed = applyLinksSchema.safeParse(request.body);
      if (!parsed.success) throw new ValidationError('Invalid links', parsed.error.flatten());
      return reply.send(await proposals.applyLinks(request.userId!, id, parsed.data.links));
    }
    const parsed = applyStarterMapSchema.safeParse(request.body);
    if (!parsed.success) throw new ValidationError('Invalid map', parsed.error.flatten());
    return reply.send(await proposals.applyNodes(request.userId!, id, parsed.data.nodes));
  });

  app.post('/ai/proposals/:id/reject', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await proposals.rejectProposal(request.userId!, id));
  });

  app.post('/ai/proposals/:id/undo', async (request, reply) => {
    const { id } = request.params as { id: string };
    return reply.send(await proposals.undoProposal(request.userId!, id));
  });

  app.get('/ai/usage', async (request, reply) => reply.send(await service.usageSummary(request.userId!)));
}

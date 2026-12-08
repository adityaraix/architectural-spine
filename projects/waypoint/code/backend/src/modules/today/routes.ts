import type { FastifyInstance } from 'fastify';
import { getStatusSuggestions, getTodayActivities } from '../../engine/run';
import { lowDataGuidance } from '../../engine/guidance';
import { explainScore } from '../../engine/scoring';
import type { ScoredCandidate } from '../../engine/types';
import { requireUser } from '../../auth/plugin';
import { db } from '../../db/client';
import { localDateString } from '../../lib/dates';
import { ValidationError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { listActive as listActiveContext } from '../context/service';
import { getTodayQuerySchema } from './schemas';

const DEFAULT_MINUTES = 30;

export async function todayRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  function parseQuery(query: unknown) {
    const parsed = getTodayQuerySchema.safeParse(query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    return parsed.data;
  }

  app.get('/today', async (request, reply) => {
    const userId = request.userId!;
    const { spaceId, intent, minutes } = parseQuery(request.query);
    await assertSpaceOwned(userId, spaceId);

    const profile = await db.profile.findUnique({ where: { userId } });
    const effectiveMinutes = minutes ?? profile?.dailyMinutes ?? DEFAULT_MINUTES;

    const activities = await getTodayActivities({
      userId,
      spaceId,
      intent,
      minutes: effectiveMinutes,
      timezone: profile?.timezone ?? 'UTC',
    });

    const [statusSuggestions, context, learnableConcepts, totalSessions, activeProjects] = await Promise.all([
      getStatusSuggestions(userId, spaceId),
      listActiveContext(userId, spaceId),
      db.concept.count({ where: { userId, spaceId, kind: { not: 'area' } } }),
      db.practiceSession.count({ where: { userId, spaceId } }),
      db.project.count({ where: { userId, spaceId, status: 'active' } }),
    ]);

    return reply.send({
      activities,
      statusSuggestions,
      context,
      // Plain counts, so the page can show a newcomer less and let more appear as they use it.
      stats: { topics: learnableConcepts, sessions: totalSessions },
      guidance: lowDataGuidance({
        learnableConcepts,
        totalSessions,
        activeProjects,
        suggestionsReturned: activities.length,
        minutes: effectiveMinutes,
      }),
    });
  });

  /**
   * The engine inspector: today's latest run for this intent with every
   * candidate (selected or not), its score split into per-term
   * contributions, and why it lost if it did. Read-only; never regenerates.
   */
  app.get('/today/inspect', async (request, reply) => {
    const userId = request.userId!;
    const { spaceId, intent } = parseQuery(request.query);
    await assertSpaceOwned(userId, spaceId);

    const profile = await db.profile.findUnique({ where: { userId } });
    const localDate = localDateString(profile?.timezone ?? 'UTC');

    const run = await db.recommendationRun.findFirst({
      where: { userId, spaceId, intent, localDate },
      orderBy: { createdAt: 'desc' },
    });
    if (!run) return reply.send({ run: null, candidates: [] });

    const stored = Array.isArray(run.candidates) ? (run.candidates as unknown as ScoredCandidate[]) : [];
    const candidates = stored.map((candidate) => ({
      key: candidate.key,
      title: candidate.title,
      reason: candidate.reason,
      type: candidate.type,
      tier: candidate.tier,
      estimatedMinutes: candidate.estimatedMinutes,
      score: candidate.score,
      selected: candidate.selected,
      rank: candidate.rank ?? null,
      rejectedBecause: candidate.rejectedBecause ?? null,
      breakdown: explainScore(candidate, intent, run.localDate),
    }));

    return reply.send({
      run: { id: run.id, intent: run.intent, minutes: run.minutes, engineVersion: run.engineVersion, createdAt: run.createdAt },
      candidates,
    });
  });
}

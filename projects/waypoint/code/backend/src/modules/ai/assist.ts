import {
  questionsTask,
  reflectionTask,
  rewriteTask,
  summaryTask,
  type ReflectionInput,
  type RewriteStyle,
} from '../../ai/tasks/assist';
import { db } from '../../db/client';
import { ValidationError, NotFoundError } from '../../lib/errors';
import { listActive as listActiveContext } from '../context/service';
import { runTaskManual, type Manual, type PromptBundle } from './service';

export type AssistAction = 'summary' | 'rewrite' | 'questions' | 'reflection';

export type AssistResult =
  | { manualPrompt: PromptBundle }
  | { action: AssistAction; result: unknown; provider: string; model: string };

/** A short, factual snapshot of recent activity: what the model is told is fact, as opposed to the person's opinion. */
async function snapshotFor(userId: string, spaceId: string | null): Promise<ReflectionInput['snapshot']> {
  const since = new Date(Date.now() - 14 * 86_400_000);
  const scope = spaceId ? { spaceId } : {};
  const [sessions, hard, goals, context] = await Promise.all([
    db.practiceSession.aggregate({ where: { userId, ...scope, occurredAt: { gte: since } }, _count: { _all: true }, _sum: { minutes: true } }),
    db.concept.findMany({ where: { userId, ...scope, lastFeeling: 'hard', kind: { not: 'area' } }, select: { title: true }, orderBy: { lastEngagedAt: 'desc' }, take: 5 }),
    db.goal.findMany({ where: { userId, ...scope, status: 'active' }, select: { title: true }, take: 5 }),
    spaceId ? listActiveContext(userId, spaceId) : Promise.resolve([]),
  ]);
  return {
    sessionsLast14Days: sessions._count._all,
    minutesLast14Days: sessions._sum.minutes ?? 0,
    hardConcepts: hard.map((c) => c.title),
    activeContext: context.map((c) => `${c.kind}: ${c.text}`),
    goals: goals.map((g) => g.title),
  };
}

/**
 * Low-impact AI help on one of your notes. The result is returned to be shown
 * and nothing is stored or changed: using it is the user's own edit.
 */
export async function assist(
  userId: string,
  request: { action: AssistAction; noteId: string; style: RewriteStyle; manual?: Manual },
  signal?: AbortSignal,
): Promise<AssistResult> {
  const note = await db.note.findFirst({ where: { id: request.noteId, userId } });
  if (!note) throw new NotFoundError('Note');
  if (note.bodyMd.trim().length < 20) throw new ValidationError('There is not enough text in this note to work with yet.');

  const base = { title: note.title, body: note.bodyMd };
  let outcome;

  switch (request.action) {
    case 'summary':
      outcome = await runTaskManual(userId, summaryTask, base, request.manual, signal);
      break;
    case 'rewrite':
      outcome = await runTaskManual(userId, rewriteTask, { ...base, style: request.style }, request.manual, signal);
      break;
    case 'questions':
      outcome = await runTaskManual(userId, questionsTask, base, request.manual, signal);
      break;
    case 'reflection': {
      if (note.kind !== 'reflection') throw new ValidationError('Reflection analysis is for notes written as reflections.');
      const earlier = await db.note.findMany({
        where: { userId, kind: 'reflection', archivedAt: null, id: { not: note.id }, createdAt: { lt: note.createdAt }, spaceId: note.spaceId ?? undefined },
        orderBy: { createdAt: 'desc' },
        take: 2,
        select: { title: true, bodyMd: true },
      });
      const input: ReflectionInput = {
        reflection: base,
        earlier: earlier.reverse().map((e) => ({ title: e.title, body: e.bodyMd })),
        snapshot: await snapshotFor(userId, note.spaceId),
      };
      outcome = await runTaskManual(userId, reflectionTask, input, request.manual, signal);
      break;
    }
  }

  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  return { action: request.action, result: outcome.object, provider: outcome.provider, model: outcome.model };
}

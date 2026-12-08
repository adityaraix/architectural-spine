import { briefTask, explainConceptTask, lessonTask, practiceTask, resourceLessonTask, type Brief, type ExplainMode, type Explanation, type Lesson, type PracticeIdeas } from '../../ai/tasks/concept-help';
import { db } from '../../db/client';
import { readResourceText } from './resource-text';
import { briefSchema } from '../../ai/tasks/concept-help';
import { sanitizeBlocks } from '../../lib/blocks';
import { gatherConceptContext } from './concept-context';
import { cacheKey, readCache, recordCacheHit, writeCache } from './cache';
import { runTaskManual, type Manual, type PromptBundle } from './service';

export type ConceptAction = ExplainMode | 'practice' | 'lesson';

export type ConceptHelpResult =
  | { manualPrompt: PromptBundle }
  | { action: ConceptAction; result: Explanation | PracticeIdeas | Lesson; provider: string; model: string; cached?: { savedAt: string } };

/**
 * AI help on one topic: explain it, simplify it, give an example, or suggest practice. Only that
 * topic's bounded context is sent. The answer is returned to be shown; nothing is stored or changed
 * unless the person chooses to insert or save it.
 */
export async function conceptHelp(userId: string, request: { action: ConceptAction; conceptId: string; resourceId?: string; manual?: Manual; fresh?: boolean }, signal?: AbortSignal, onText?: (chunk: string, restarted?: boolean) => void): Promise<ConceptHelpResult> {
  const { context } = await gatherConceptContext(userId, request.conceptId);

  // A lesson can be taught from one of the person's own saved resources instead of from general knowledge.
  const resource = request.action === 'lesson' && request.resourceId ? await readResourceText(userId, request.resourceId, request.conceptId) : null;

  // A saved answer for the same material answers a repeat request without calling the provider. Pasting a reply
  // by hand, or asking for a fresh one, always goes through the normal path.
  const task = resource ? resourceLessonTask : request.action === 'practice' ? practiceTask : request.action === 'lesson' ? lessonTask : explainConceptTask;
  const key = cacheKey(task, { action: request.action, context: materialFor(request.action, context), resource: resource ? { id: request.resourceId, text: resource.text } : null });
  if (!request.manual && !request.fresh) {
    const saved = await readCache<Explanation | PracticeIdeas | Lesson>(userId, key);
    if (saved) {
      await recordCacheHit(userId, task);
      return { action: request.action, result: saved.payload, provider: saved.provider, model: saved.model, cached: { savedAt: saved.savedAt.toISOString() } };
    }
  }

  const outcome = resource
    ? await runTaskManual(userId, resourceLessonTask, { context, resource: { title: resource.title, kind: resource.kind, text: resource.text, truncated: resource.truncated } }, request.manual, signal, onText)
    : request.action === 'practice'
      ? await runTaskManual(userId, practiceTask, { context }, request.manual, signal)
      : request.action === 'lesson'
        ? await runTaskManual(userId, lessonTask, { context }, request.manual, signal, onText)
        : await runTaskManual(userId, explainConceptTask, { context, mode: request.action }, request.manual, signal);

  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  // A diagram or table the model wrote is kept only if it is valid; otherwise it becomes plain code.
  const result =
    request.action === 'practice'
      ? outcome.object
      : request.action === 'lesson'
        ? cleanLesson(outcome.object as Lesson)
        : { text: sanitizeBlocks((outcome.object as Explanation).text).text };
  if (!request.manual) await writeCache(userId, task.name, key, result, outcome.provider, outcome.model);
  return { action: request.action, result, provider: outcome.provider, model: outcome.model };
}

/** The same block rules as a single explanation, applied to every section of a lesson. */
function cleanLesson(lesson: Lesson): Lesson {
  return { ...lesson, sections: lesson.sections.map((s) => ({ ...s, body: sanitizeBlocks(s.body).text })) };
}

/**
 * What a saved answer is keyed on. A lesson ignores what the person has written on the topic, so adding the lesson to
 * the topic (or taking a note) does not make it vanish from the Study tab; "Generate again" refreshes it.
 */
function materialFor(action: ConceptAction, context: Awaited<ReturnType<typeof gatherConceptContext>>['context']) {
  return action === 'lesson' ? { ...context, body: '', notes: [] } : context;
}

/** A saved answer for this topic and action (and resource, for a lesson taught from one), if there is one. Never calls the AI. */
export async function savedConceptHelp(userId: string, conceptId: string, action: ConceptAction, resourceId?: string) {
  const { context } = await gatherConceptContext(userId, conceptId);
  const resource = action === 'lesson' && resourceId ? await readResourceText(userId, resourceId, conceptId).catch(() => null) : null;
  const task = resource ? resourceLessonTask : action === 'practice' ? practiceTask : action === 'lesson' ? lessonTask : explainConceptTask;
  const saved = await readCache<Explanation | PracticeIdeas | Lesson>(userId, cacheKey(task, { action, context: materialFor(action, context), resource: resource ? { id: resourceId, text: resource.text } : null }));
  return saved ? { action, result: saved.payload, provider: saved.provider, model: saved.model, cached: { savedAt: saved.savedAt.toISOString() } } : null;
}

// ---------------------------------------------------------------- the brief every topic carries

export type StoredBrief = Brief & { writtenBy: string; at: string };

/** The brief saved on a topic, if it has a well-formed one. */
export function readBrief(metadata: unknown): StoredBrief | null {
  const raw = (metadata as { brief?: unknown } | null)?.brief;
  const parsed = raw && typeof raw === 'object' ? briefSchemaSafe(raw) : null;
  return parsed && typeof (raw as { writtenBy?: unknown }).writtenBy === 'string' ? { ...parsed, writtenBy: (raw as StoredBrief).writtenBy, at: String((raw as StoredBrief).at ?? '') } : null;
}

function briefSchemaSafe(raw: unknown): Brief | null {
  const r = briefSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/**
 * Gives a topic its definition and a few key facts, and keeps them on the topic (so the page is never empty, and
 * the AI is asked once, not on every visit). Asking again with `fresh` replaces them.
 */
export async function topicBrief(userId: string, request: { conceptId: string; manual?: Manual; fresh?: boolean }, signal?: AbortSignal) {
  const { context } = await gatherConceptContext(userId, request.conceptId);
  const concept = await db.concept.findFirstOrThrow({ where: { id: request.conceptId, userId }, select: { metadata: true } });
  const existing = readBrief(concept.metadata);
  if (existing && !request.fresh && !request.manual) return { brief: existing, cached: true as const };

  const outcome = await runTaskManual(userId, briefTask, { context }, request.manual, signal);
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  const brief: StoredBrief = { ...outcome.object, writtenBy: outcome.provider, at: new Date().toISOString() };
  const metadata = { ...((concept.metadata as Record<string, unknown> | null) ?? {}), brief };
  await db.concept.update({ where: { id: request.conceptId }, data: { metadata: metadata as object } });
  return { brief, cached: false as const };
}

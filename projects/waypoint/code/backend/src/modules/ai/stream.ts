import type { FastifyReply, FastifyRequest } from 'fastify';
import { extractLessonProgress } from '../../ai/partial-lesson';
import { sanitizeBlocks } from '../../lib/blocks';
import { db } from '../../db/client';
import { AppError, NotFoundError } from '../../lib/errors';
import { conceptHelp, type ConceptAction } from './concept';

interface StreamRequest {
  action: ConceptAction;
  conceptId: string;
  resourceId?: string;
  fresh?: boolean;
}

/**
 * Answers topic help as a stream of server-sent events, so a lesson can be read while it is still being written:
 *   summary  the lesson's opening, once it is complete
 *   section  one finished section (its diagram or table already checked), in order
 *   done     the final, validated result: exactly what the ordinary request would have returned
 *   error    why it failed (the same codes as the ordinary request)
 * What was streamed is only a preview. `done` is the answer; it replaces the preview, and only it is saved.
 */
export async function streamConceptHelp(request: FastifyRequest, reply: FastifyReply, input: StreamRequest): Promise<void> {
  const userId = request.userId!;
  // Someone else's topic (or none) is an ordinary 404, answered before any stream is opened.
  if (!(await db.concept.findFirst({ where: { id: input.conceptId, userId }, select: { id: true } }))) throw new NotFoundError('Concept');
  const controller = new AbortController();

  reply.hijack();
  const res = reply.raw;
  // Stop the AI call if the browser goes away. This listens on the response, not the request: a request's own 'close'
  // fires as soon as its body has been read, which is not a disconnect.
  res.on('close', () => {
    if (!res.writableFinished) controller.abort();
  });
  res.writeHead(200, {
    ...(reply.getHeaders() as Record<string, string | number | string[]>),
    'Content-Type': 'text/event-stream; charset=utf-8',
    // no-transform keeps proxies from compressing (and so buffering) the stream
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (event: string, data: unknown) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  send('open', {});

  let text = '';
  let sentSummary = false;
  let sentSections = 0;
  const onText = (chunk: string, restarted?: boolean) => {
    if (restarted) {
      text = '';
      return;
    }
    text += chunk;
    if (input.action !== 'lesson') return;
    const progress = extractLessonProgress(text);
    if (!sentSummary && progress.summary) {
      sentSummary = true;
      send('summary', { text: progress.summary });
    }
    while (sentSections < progress.sections.length) {
      const section = progress.sections[sentSections];
      send('section', { index: sentSections, heading: section.heading, body: sanitizeBlocks(section.body).text });
      sentSections += 1;
    }
  };

  try {
    const result = await conceptHelp(userId, input, controller.signal, onText);
    send('done', 'manualPrompt' in result ? { manual: result.manualPrompt } : result);
  } catch (error) {
    if (!controller.signal.aborted) {
      const app = error as Partial<AppError> & { clientDetails?: unknown };
      send('error', { message: app.message ?? 'Something went wrong.', code: app.code ?? 'unknown', status: app.statusCode ?? 500, details: app.clientDetails });
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}

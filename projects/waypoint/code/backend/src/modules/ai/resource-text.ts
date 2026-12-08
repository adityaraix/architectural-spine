import { env } from '../../env';
import { db } from '../../db/client';
import { AppError, NotFoundError } from '../../lib/errors';
import { htmlToText } from '../../lib/html-text';
import { safeFetch } from '../../lib/safe-fetch';
import { storage } from '../../storage';
import { extractPdfText } from '../../storage/pdf-text';

/** How much of a resource is given to the AI. Past this the lesson says only the start was used. */
export const MAX_RESOURCE_CHARS = 12_000;
const MIN_USEFUL_CHARS = 40;

export interface ResourceText {
  title: string;
  kind: string;
  text: string;
  truncated: boolean;
  /** Where the words came from, for the person to see. */
  origin: Array<'pdf' | 'page' | 'pasted'>;
}

/**
 * The words of one of the person's saved resources, to teach from: an attached PDF, the page at its link, and any
 * text they pasted into it. The resource must be theirs and be linked to the topic being studied. Nothing is
 * stored; the text is read when asked for.
 */
export async function readResourceText(userId: string, resourceId: string, conceptId: string): Promise<ResourceText> {
  const resource = await db.resource.findFirst({
    where: { id: resourceId, userId, resourceConcepts: { some: { conceptId } } },
    include: { storedFiles: { where: { kind: 'pdf' }, orderBy: { createdAt: 'asc' }, take: 1 } },
  });
  if (!resource) throw new NotFoundError('Resource');

  const parts: string[] = [];
  const origin: ResourceText['origin'] = [];
  const problems: string[] = [];

  const pdf = resource.storedFiles[0];
  if (pdf) {
    try {
      const bytes = await storage.read(pdf.storageKey);
      parts.push((await extractPdfText(bytes)).text);
      origin.push('pdf');
    } catch {
      problems.push('the attached PDF could not be read');
    }
  }
  if (resource.url && parts.length === 0) {
    try {
      const page = await safeFetch(resource.url, { allowPrivate: env.ALLOW_PRIVATE_FETCH });
      if (/^application\/pdf/i.test(page.contentType)) parts.push((await extractPdfText(page.body)).text);
      else {
        const html = page.body.toString('utf8');
        const { title, text } = /^text\/plain/i.test(page.contentType) ? { title: '', text: html } : htmlToText(html);
        parts.push([title, text].filter(Boolean).join('\n\n'));
      }
      origin.push('page');
    } catch (error) {
      problems.push(error instanceof AppError ? error.message : 'the page could not be fetched');
    }
  }
  if (resource.summary?.trim()) {
    parts.push(resource.summary.trim());
    origin.push('pasted');
  }

  const full = parts.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (full.length < MIN_USEFUL_CHARS) {
    throw new AppError(
      `There is not enough text in this resource to learn from${problems.length ? ` (${problems.join('; ')})` : ''}. Paste the text into it, attach a PDF, or give a link to a readable page. Videos cannot be read: paste their transcript instead.`,
      422,
      'too_little_text',
    );
  }
  return { title: resource.title, kind: resource.kind, text: full.slice(0, MAX_RESOURCE_CHARS), truncated: full.length > MAX_RESOURCE_CHARS, origin };
}

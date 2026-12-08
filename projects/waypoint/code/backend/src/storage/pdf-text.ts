import { AppError } from '../lib/errors';
import { importEsm } from '../lib/esm-import';

export const MAX_PDF_PAGES = 40;

class UnreadablePdfError extends AppError {
  constructor(cause?: unknown) {
    super('That PDF could not be read. It may be damaged or password-protected.', 422, 'unreadable_pdf');
    // Kept for logs and tests; never sent to the client.
    if (cause !== undefined) this.cause = cause;
  }
}

class NoPdfTextError extends AppError {
  constructor() {
    super('This PDF has no selectable text. It may be a scan, which this app cannot read.', 422, 'no_text');
  }
}

interface Unpdf {
  getDocumentProxy(data: Uint8Array): Promise<unknown>;
  extractText(doc: unknown, options: { mergePages: true }): Promise<{ totalPages: number; text: string }>;
}

/**
 * The text of a PDF, from its first pages. Reading a PDF is parsing untrusted
 * input, so it is bounded (pages) and any parser failure becomes one clear
 * "could not be read" answer instead of a crash.
 */
export async function extractPdfText(bytes: Uint8Array): Promise<{ text: string; pages: number; truncated: boolean }> {
  let result: { totalPages: number; text: string };
  try {
    const unpdf = await importEsm<Unpdf>('unpdf');
    const doc = (await unpdf.getDocumentProxy(new Uint8Array(bytes))) as { numPages: number };
    if (doc.numPages > MAX_PDF_PAGES) {
      // Only the first pages are read: a long book should not stall the server.
      const limited = await readFirstPages(unpdf, doc, MAX_PDF_PAGES);
      result = { totalPages: doc.numPages, text: limited };
    } else {
      result = await unpdf.extractText(doc, { mergePages: true });
    }
  } catch (error) {
    throw new UnreadablePdfError(error);
  }

  const text = result.text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (text.length < 20) throw new NoPdfTextError();
  return { text, pages: result.totalPages, truncated: result.totalPages > MAX_PDF_PAGES };
}

async function readFirstPages(unpdf: Unpdf, doc: { numPages: number }, limit: number): Promise<string> {
  const proxy = doc as unknown as { getPage(n: number): Promise<{ getTextContent(): Promise<{ items: Array<{ str?: string }> }> }> };
  const pages: string[] = [];
  for (let n = 1; n <= limit; n += 1) {
    const page = await proxy.getPage(n);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str ?? '').join(' '));
  }
  void unpdf;
  return pages.join('\n\n');
}

import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireUser } from '../../auth/plugin';
import { db } from '../../db/client';
import { AppError, NotFoundError, ValidationError } from '../../lib/errors';
import { MAX_UPLOAD_BYTES, storage, USER_QUOTA_BYTES } from '../../storage';
import { usageFor } from '../../storage/files';
import { FileTooLargeError } from '../../storage/local';
import { parseRange } from '../../storage/range';
import { safeDisplayName, sniff } from '../../storage/sniff';
import { assertSpaceOwned } from '../spaces/service';

class UnsupportedFileError extends AppError {
  constructor() {
    super('Only PDF and audio files (MP3, WAV, M4A, OGG, FLAC, WebM) can be uploaded.', 415, 'unsupported_file');
  }
}

class StorageFullError extends AppError {
  constructor(message: string) {
    super(message, 413, 'storage_full');
  }
}

const attachSchema = z.object({
  spaceId: z.string().uuid().optional(),
  creationId: z.string().uuid().optional(),
  resourceId: z.string().uuid().optional(),
  noteId: z.string().uuid().optional(),
});

const listSchema = z.object({
  spaceId: z.string().uuid().optional(),
  creationId: z.string().uuid().optional(),
  resourceId: z.string().uuid().optional(),
  noteId: z.string().uuid().optional(),
  kind: z.enum(['pdf', 'audio']).optional(),
});

/** Reads enough of the stream to look at the first bytes, then hands back a stream that still contains them. */
async function peek(source: Readable, bytes: number): Promise<{ head: Buffer; stream: Readable }> {
  const iterator = source[Symbol.asyncIterator]();
  const chunks: Buffer[] = [];
  let have = 0;
  while (have < bytes) {
    const next = await iterator.next();
    if (next.done) break;
    chunks.push(next.value as Buffer);
    have += (next.value as Buffer).length;
  }
  const head = Buffer.concat(chunks);
  const stream = Readable.from(
    (async function* () {
      if (head.length > 0) yield head;
      for (;;) {
        const next = await iterator.next();
        if (next.done) return;
        yield next.value as Buffer;
      }
    })(),
  );
  return { head, stream };
}

/** What the API says about a file. The storage key never leaves the server. */
export function publicFile(f: { id: string; name: string; kind: string; mime: string; size: number; spaceId: string | null; creationId: string | null; resourceId: string | null; noteId: string | null; createdAt: Date }) {
  return { id: f.id, name: f.name, kind: f.kind, mime: f.mime, size: f.size, spaceId: f.spaceId, creationId: f.creationId, resourceId: f.resourceId, noteId: f.noteId, createdAt: f.createdAt };
}

export async function fileRoutes(app: FastifyInstance) {
  // One byte past the limit on purpose: the parser silently truncates at its limit instead of
  // failing, so a file of exactly the limit and a file cut off at the limit look the same.
  // Reading one more byte lets the size check in storage.put see the file is too big.
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES + 1, files: 1, fields: 8, fieldSize: 200 } });
  app.addHook('preHandler', requireUser);

  /**
   * Upload one file. Send any of spaceId / creationId / resourceId / noteId as
   * form fields BEFORE the file part (multipart fields are read in order).
   */
  app.post('/files', async (request, reply) => {
    const userId = request.userId!;
    const part = await request.file();
    if (!part) throw new ValidationError('No file was sent');

    const fields = attachSchema.safeParse(
      Object.fromEntries(['spaceId', 'creationId', 'resourceId', 'noteId'].map((name) => {
        const f = part.fields[name];
        return [name, f && !Array.isArray(f) && 'value' in f && f.value ? String(f.value) : undefined];
      })),
    );
    if (!fields.success) {
      part.file.resume();
      throw new ValidationError('Invalid upload details', fields.error.flatten());
    }
    const attach = fields.data;
    const targets = [attach.creationId, attach.resourceId, attach.noteId].filter(Boolean);
    if (targets.length > 1) {
      part.file.resume();
      throw new ValidationError('Attach a file to one thing at a time');
    }

    // Ownership of everything it will be attached to, before any bytes are kept.
    let spaceId = attach.spaceId ?? null;
    try {
      if (spaceId) await assertSpaceOwned(userId, spaceId);
      if (attach.creationId) {
        const row = await db.creation.findFirst({ where: { id: attach.creationId, userId }, select: { spaceId: true } });
        if (!row) throw new NotFoundError('Creation');
        spaceId = spaceId ?? row.spaceId;
      }
      if (attach.resourceId) {
        const row = await db.resource.findFirst({ where: { id: attach.resourceId, userId }, select: { spaceId: true } });
        if (!row) throw new NotFoundError('Resource');
        spaceId = spaceId ?? row.spaceId;
      }
      if (attach.noteId) {
        const row = await db.note.findFirst({ where: { id: attach.noteId, userId }, select: { spaceId: true } });
        if (!row) throw new NotFoundError('Note');
        spaceId = spaceId ?? row.spaceId;
      }
    } catch (error) {
      part.file.resume();
      throw error;
    }

    const { head, stream } = await peek(part.file, 16);
    const kind = sniff(head);
    if (!kind) {
      stream.resume();
      throw new UnsupportedFileError();
    }

    const used = (await usageFor(userId)).bytes;
    const room = USER_QUOTA_BYTES - used;
    if (room <= 0) {
      stream.resume();
      throw new StorageFullError('Your storage is full. Delete something first.');
    }

    const id = randomUUID();
    const storageKey = `${userId}/${id}.${kind.ext}`;
    let stored;
    try {
      stored = await storage.put(storageKey, stream, { maxBytes: Math.min(MAX_UPLOAD_BYTES, room) });
    } catch (error) {
      if (error instanceof FileTooLargeError) {
        const overQuota = room < MAX_UPLOAD_BYTES;
        throw new StorageFullError(overQuota ? 'That would take you over your storage limit.' : `That file is larger than the ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB limit.`);
      }
      throw error;
    }

    // Defence in depth: whatever the parser did, never keep a file it says it cut short.
    if (part.file.truncated) {
      await storage.delete(storageKey).catch(() => undefined);
      throw new StorageFullError(`That file is larger than the ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB limit.`);
    }

    try {
      const row = await db.storedFile.create({
        data: {
          id,
          userId,
          spaceId,
          name: safeDisplayName(part.filename, kind.ext),
          kind: kind.kind,
          mime: kind.mime,
          size: stored.size,
          sha256: stored.sha256,
          storageKey,
          creationId: attach.creationId,
          resourceId: attach.resourceId,
          noteId: attach.noteId,
        },
      });
      return reply.code(201).send(publicFile(row));
    } catch (error) {
      await storage.delete(storageKey).catch(() => undefined); // no record, so no bytes either
      throw error;
    }
  });

  app.get('/files/usage', async (request, reply) => {
    const usage = await usageFor(request.userId!);
    return reply.send({ ...usage, quotaBytes: USER_QUOTA_BYTES, maxUploadBytes: MAX_UPLOAD_BYTES });
  });

  app.get('/files', async (request, reply) => {
    const parsed = listSchema.safeParse(request.query);
    if (!parsed.success) throw new ValidationError('Invalid query', parsed.error.flatten());
    const rows = await db.storedFile.findMany({ where: { userId: request.userId!, ...parsed.data }, orderBy: { createdAt: 'desc' }, take: 200 });
    return reply.send(rows.map(publicFile));
  });

  app.get('/files/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const file = await db.storedFile.findFirst({ where: { id, userId: request.userId! } });
    if (!file) throw new NotFoundError('File');

    let size: number;
    try {
      size = await storage.size(file.storageKey);
    } catch {
      throw new AppError('This file is no longer on the server.', 410, 'file_missing');
    }

    const range = parseRange(request.headers.range, size);
    if (range === 'unsatisfiable') return reply.code(416).header('Content-Range', `bytes */${size}`).send();

    // Audio plays in the page; a PDF is only ever downloaded, never rendered from our origin.
    const inline = file.kind === 'audio';
    const ascii = file.name.replace(/[^\x20-\x7e]/g, '_').replace(/"/g, '');
    reply
      .header('Content-Type', file.mime)
      .header('X-Content-Type-Options', 'nosniff')
      .header('Cache-Control', 'private, max-age=300')
      .header('Accept-Ranges', 'bytes')
      .header('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`);

    if (range) {
      return reply
        .code(206)
        .header('Content-Range', `bytes ${range.start}-${range.end}/${size}`)
        .header('Content-Length', range.end - range.start + 1)
        .send(storage.open(file.storageKey, range));
    }
    return reply.header('Content-Length', size).send(storage.open(file.storageKey));
  });

  app.delete('/files/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const file = await db.storedFile.findFirst({ where: { id, userId: request.userId! } });
    if (!file) throw new NotFoundError('File');
    await storage.delete(file.storageKey).catch(() => undefined);
    await db.storedFile.delete({ where: { id } });
    return reply.code(204).send();
  });
}

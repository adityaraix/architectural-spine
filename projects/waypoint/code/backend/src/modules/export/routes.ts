import type { FastifyInstance } from 'fastify';
import { requireUser } from '../../auth/plugin';
import { ValidationError } from '../../lib/errors';
import { buildFilesZipStream, buildFullExport, buildNotesZipStream } from './service';

export async function exportRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireUser);

  app.get('/export', async (request, reply) => {
    const { format } = request.query as { format?: string };

    if (format === 'notes-zip') {
      reply.header('Content-Type', 'application/zip');
      reply.header('Content-Disposition', 'attachment; filename="waypoint-notes.zip"');
      return reply.send(buildNotesZipStream(request.userId!));
    }

    if (format === 'files-zip') {
      reply.header('Content-Type', 'application/zip');
      reply.header('Content-Disposition', 'attachment; filename="waypoint-files.zip"');
      return reply.send(buildFilesZipStream(request.userId!));
    }

    if (!format || format === 'json') {
      const data = await buildFullExport(request.userId!);
      reply.header('Content-Type', 'application/json');
      reply.header('Content-Disposition', 'attachment; filename="waypoint-export.json"');
      return reply.send(data);
    }

    throw new ValidationError('Unknown export format. Use "json", "notes-zip" or "files-zip".');
  });
}

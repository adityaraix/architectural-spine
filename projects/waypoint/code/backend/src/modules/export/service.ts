import { Readable } from 'node:stream';
import archiver from 'archiver';
import { db } from '../../db/client';
import { storage } from '../../storage';

export const EXPORT_SCHEMA_VERSION = 3;

/**
 * Every table the user owns, as plain data. Deliberately excludes
 * credentials (passwordHash) and session tokens -- this is a data export,
 * not a backup of secrets. Join tables are fetched through their parent's
 * userId since they don't carry one directly.
 */
export async function buildFullExport(userId: string) {
  const [
    account,
    profile,
    spaces,
    concepts,
    conceptLinks,
    goals,
    goalConcepts,
    goalProjects,
    inboxItems,
    notes,
    resources,
    resourceConcepts,
    resourceProjects,
    resourceGoals,
    projects,
    projectConcepts,
    creations,
    creationConcepts,
    recommendationRuns,
    activities,
    activityConcepts,
    practiceSessions,
    sessionConcepts,
    contextItems,
    storedFiles,
  ] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, createdAt: true } }),
    db.profile.findUnique({ where: { userId } }),
    db.space.findMany({ where: { userId } }),
    db.concept.findMany({ where: { userId } }),
    db.conceptLink.findMany({ where: { userId } }),
    db.goal.findMany({ where: { userId } }),
    db.goalConcept.findMany({ where: { goal: { userId } } }),
    db.goalProject.findMany({ where: { goal: { userId } } }),
    db.inboxItem.findMany({ where: { userId } }),
    db.note.findMany({ where: { userId } }),
    db.resource.findMany({ where: { userId } }),
    db.resourceConcept.findMany({ where: { resource: { userId } } }),
    db.resourceProject.findMany({ where: { resource: { userId } } }),
    db.resourceGoal.findMany({ where: { resource: { userId } } }),
    db.project.findMany({ where: { userId } }),
    db.projectConcept.findMany({ where: { project: { userId } } }),
    db.creation.findMany({ where: { userId } }),
    db.creationConcept.findMany({ where: { creation: { userId } } }),
    db.recommendationRun.findMany({ where: { userId } }),
    db.activity.findMany({ where: { userId } }),
    db.activityConcept.findMany({ where: { activity: { userId } } }),
    db.practiceSession.findMany({ where: { userId } }),
    db.sessionConcept.findMany({ where: { session: { userId } } }),
    db.contextItem.findMany({ where: { userId } }),
    // Metadata only: the bytes are in the files zip, and the storage key is internal.
    db.storedFile.findMany({ where: { userId }, select: { id: true, name: true, kind: true, mime: true, size: true, sha256: true, spaceId: true, creationId: true, resourceId: true, noteId: true, createdAt: true } }),
  ]);

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    account,
    profile,
    spaces,
    concepts,
    conceptLinks,
    goals,
    goalConcepts,
    goalProjects,
    inboxItems,
    notes,
    resources,
    resourceConcepts,
    resourceProjects,
    resourceGoals,
    projects,
    projectConcepts,
    creations,
    creationConcepts,
    recommendationRuns,
    activities,
    activityConcepts,
    practiceSessions,
    sessionConcepts,
    contextItems,
    storedFiles,
  };
}

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
  return cleaned || 'untitled';
}

function noteFrontMatter(note: { title: string; kind: string; tags: string[]; pinned: boolean; createdAt: Date; updatedAt: Date }): string {
  const lines = [
    '---',
    `title: ${JSON.stringify(note.title)}`,
    `kind: ${note.kind}`,
    `tags: [${note.tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `pinned: ${note.pinned}`,
    `createdAt: ${note.createdAt.toISOString()}`,
    `updatedAt: ${note.updatedAt.toISOString()}`,
    '---',
    '',
  ];
  return lines.join('\n');
}

/** A zip of every note as a standalone .md file, front-matter + body. */
export function buildNotesZipStream(userId: string): Readable {
  const archive = archiver('zip', { zlib: { level: 9 } });
  const usedNames = new Map<string, number>();

  db.note
    .findMany({ where: { userId }, orderBy: { createdAt: 'asc' } })
    .then((notes) => {
      for (const note of notes) {
        const base = sanitizeFilename(note.title || note.id.slice(0, 8));
        const count = usedNames.get(base) ?? 0;
        usedNames.set(base, count + 1);
        const filename = count === 0 ? `${base}.md` : `${base}-${count + 1}.md`;

        const content = `${noteFrontMatter(note)}${note.bodyMd}\n`;
        archive.append(content, { name: filename });
      }
      archive.finalize();
    })
    .catch((error) => archive.emit('error', error));

  return archive;
}

/**
 * A zip of every uploaded file, named `<id>-<original name>` so two files with
 * the same name never collide and each can be matched to `storedFiles` in the
 * JSON export. Bytes are streamed from storage one file at a time.
 */
export function buildFilesZipStream(userId: string): Readable {
  const archive = archiver('zip', { zlib: { level: 1 } }); // audio and PDFs are already compressed

  db.storedFile
    .findMany({ where: { userId }, orderBy: { createdAt: 'asc' } })
    .then((files) => {
      for (const file of files) archive.append(storage.open(file.storageKey), { name: `${file.id}-${sanitizeFilename(file.name)}` });
      archive.finalize();
    })
    .catch((error) => archive.emit('error', error));

  return archive;
}

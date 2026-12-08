import type { NoteKind, Prisma } from '@prisma/client';
import { db } from '../../db/client';
import { deleteFilesWhere } from '../../storage/files';
import { NotFoundError } from '../../lib/errors';
import { extractWikiLinks, normalizeTags } from '../../lib/wikilinks';
import { assertSpaceOwned } from '../spaces/service';

export interface CreateNoteInput {
  userId: string;
  spaceId?: string;
  kind: NoteKind;
  title: string;
  bodyMd: string;
  tags: string[];
  /** Set by the side-notes panel: the page this was written on. */
  originType?: string;
  originId?: string;
}

type NoteRow = Awaited<ReturnType<typeof getNoteOrThrow>>;

export interface NoteLinks {
  /** [[Title]] references that match one of the user's concepts right now. */
  linkedConcepts: Array<{ id: string; title: string }>;
  /** [[Title]] references with no matching concept yet. */
  unresolvedLinks: string[];
}

/**
 * Links are resolved when a note is read, not stored: a note written before
 * its concept existed starts linking the moment the concept does, and a
 * renamed or deleted concept can never leave a dangling row behind. A note
 * pinned to a space only matches concepts from that space.
 */
export async function resolveNoteLinks(note: Pick<NoteRow, 'userId' | 'spaceId' | 'bodyMd'>): Promise<NoteLinks> {
  const titles = extractWikiLinks(note.bodyMd);
  if (titles.length === 0) return { linkedConcepts: [], unresolvedLinks: [] };

  const concepts = await db.concept.findMany({
    where: {
      userId: note.userId,
      spaceId: note.spaceId ?? undefined,
      OR: titles.map((title) => ({ title: { equals: title, mode: 'insensitive' as const } })),
    },
    select: { id: true, title: true },
    orderBy: { createdAt: 'asc' },
  });

  const byTitle = new Map<string, { id: string; title: string }>();
  for (const concept of concepts) {
    const key = concept.title.toLowerCase();
    if (!byTitle.has(key)) byTitle.set(key, concept);
  }

  const linkedConcepts: NoteLinks['linkedConcepts'] = [];
  const unresolvedLinks: string[] = [];
  for (const title of titles) {
    const match = byTitle.get(title.toLowerCase());
    if (match) linkedConcepts.push(match);
    else unresolvedLinks.push(title);
  }
  return { linkedConcepts, unresolvedLinks };
}

/** The first real line of a note, without markdown headings, for listing a note that has no title. */
export function noteExcerpt(bodyMd: string, max = 80): string {
  const lines = bodyMd
    .split('\n')
    .map((l) => l.replace(/^#{1,6}\s*/, '').trim())
    .filter((l) => l && !l.startsWith('```'));
  // A line that is only a [[link]] (what the side panel starts a note on a topic with) is skipped in
  // favour of what was written after it; a note that is only a link is listed by the link.
  const prose = lines.find((l) => !/^\[\[[^\[\]]+\]\]$/.test(l)) ?? lines[0];
  if (!prose) return '';
  const line = prose.replace(/\[\[([^\[\]]+)\]\]/g, '$1');
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

export async function withLinks(note: NoteRow) {
  return { ...note, ...(await resolveNoteLinks(note)) };
}

export async function createNote(input: CreateNoteInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  return withLinks(await db.note.create({ data: { ...input, tags: normalizeTags(input.tags) } }));
}

/**
 * Non-archived notes whose text links to this concept by title, newest first.
 * The database `contains` is only a pre-filter: Prisma doesn't escape the
 * LIKE wildcards `%` and `_`, so a title containing them would over-match.
 * Each candidate is therefore confirmed with the same parser the editor uses.
 */
export async function listNotesMentioning(userId: string, concept: { title: string; spaceId: string }) {
  const candidates = await db.note.findMany({
    where: {
      userId,
      archivedAt: null,
      OR: [{ spaceId: concept.spaceId }, { spaceId: null }],
      bodyMd: { contains: `[[${concept.title}]]`, mode: 'insensitive' },
    },
    select: { id: true, title: true, updatedAt: true, pinned: true, bodyMd: true },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  });

  const wanted = concept.title.trim().replace(/\s+/g, ' ').toLowerCase();
  return candidates
    .filter((note) => extractWikiLinks(note.bodyMd).some((title) => title.toLowerCase() === wanted))
    .slice(0, 50)
    .map(({ bodyMd, ...note }) => ({ ...note, excerpt: noteExcerpt(bodyMd) }));
}

export interface ListNotesFilters {
  spaceId?: string;
  pinned?: boolean;
  archived?: boolean;
  tag?: string;
  kind?: NoteKind;
  q?: string;
  originType?: string;
  originId?: string;
}

export async function listNotes(userId: string, filters: ListNotesFilters) {
  const where: Prisma.NoteWhereInput = {
    userId,
    spaceId: filters.spaceId,
    pinned: filters.pinned,
    archivedAt: filters.archived ? { not: null } : null,
    kind: filters.kind,
    tags: filters.tag ? { has: filters.tag.trim().toLowerCase() } : undefined,
    originType: filters.originType,
    originId: filters.originId,
  };

  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: 'insensitive' } },
      { bodyMd: { contains: filters.q, mode: 'insensitive' } },
    ];
  }

  return db.note.findMany({ where, orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }] });
}

export async function getNoteOrThrow(userId: string, id: string) {
  const note = await db.note.findFirst({ where: { id, userId } });
  if (!note) throw new NotFoundError('Note');
  return note;
}

export interface UpdateNoteInput {
  title?: string;
  bodyMd?: string;
  tags?: string[];
  pinned?: boolean;
}

export async function updateNote(userId: string, id: string, input: UpdateNoteInput) {
  await getNoteOrThrow(userId, id);
  const data = { ...input, tags: input.tags ? normalizeTags(input.tags) : undefined };
  return withLinks(await db.note.update({ where: { id }, data }));
}

export async function archiveNote(userId: string, id: string) {
  await getNoteOrThrow(userId, id);
  await db.note.update({ where: { id }, data: { archivedAt: new Date() } });
}

export async function deleteNote(userId: string, id: string) {
  await getNoteOrThrow(userId, id);
  await deleteFilesWhere({ noteId: id });
  await db.note.delete({ where: { id } });
}

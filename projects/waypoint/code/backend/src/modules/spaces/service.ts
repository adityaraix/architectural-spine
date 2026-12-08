import type { Prisma } from '@prisma/client';
import { db } from '../../db/client';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { deleteFilesWhere } from '../../storage/files';
import { cleanProfile, type LearnerProfile } from './profile';
import type { SessionField } from './schemas';

interface SpaceSettings {
  sessionFields?: SessionField[];
  profile?: LearnerProfile;
  [key: string]: unknown;
}

function readSettings(value: unknown): SpaceSettings {
  return value && typeof value === 'object' ? (value as SpaceSettings) : {};
}

/**
 * Every create path that accepts a spaceId must call this first: the
 * userId column alone doesn't stop a row from pointing at someone else's
 * space. A missing space is reported as not-found, never as forbidden, so
 * foreign space ids can't be probed.
 */
export async function assertSpaceOwned(userId: string, spaceId: string | undefined): Promise<void> {
  if (!spaceId) return;
  const space = await db.space.findFirst({ where: { id: spaceId, userId }, select: { id: true } });
  if (!space) throw new NotFoundError('Space');
}

export interface CreateSpaceInput {
  userId: string;
  name: string;
  domainKey: string;
  sessionFields: SessionField[];
  profile?: LearnerProfile;
  makeDefault?: boolean;
}

export async function createSpace(input: CreateSpaceInput) {
  return db.$transaction(async (tx) => {
    const space = await tx.space.create({
      data: {
        userId: input.userId,
        name: input.name,
        domainKey: input.domainKey,
        settings: { sessionFields: input.sessionFields, ...(input.profile && Object.keys(cleanProfile(input.profile)).length ? { profile: cleanProfile(input.profile) } : {}) },
      },
    });

    // The first space a user creates becomes their default automatically; a later one
    // only does when asked (the "new space" flow opens straight into the space just made).
    const profile = await tx.profile.findUnique({ where: { userId: input.userId } });
    if (profile && (!profile.defaultSpaceId || input.makeDefault)) {
      await tx.profile.update({ where: { userId: input.userId }, data: { defaultSpaceId: space.id } });
    }

    return space;
  });
}

export async function listSpaces(userId: string) {
  return db.space.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
}

/** Every space with a plain count of what is inside it, so a mistaken one is easy to spot before deleting it. */
export async function summariseSpaces(userId: string) {
  const rows = await db.space.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      domainKey: true,
      createdAt: true,
      _count: { select: { concepts: { where: { kind: { not: 'area' } } }, notes: true, practiceSessions: true, resources: true, projects: true, storedFiles: true } },
    },
  });
  const profile = await db.profile.findUnique({ where: { userId }, select: { defaultSpaceId: true } });
  return rows.map(({ _count, ...space }) => ({
    ...space,
    current: space.id === profile?.defaultSpaceId,
    counts: { topics: _count.concepts, notes: _count.notes, sessions: _count.practiceSessions, resources: _count.resources, projects: _count.projects, files: _count.storedFiles },
  }));
}

export interface UpdateSpaceInput {
  name?: string;
  domainKey?: string;
  sessionFields?: SessionField[];
  /** Replaces the learner profile; null removes it. */
  profile?: LearnerProfile | null;
}

export async function updateSpace(userId: string, id: string, input: UpdateSpaceInput) {
  const existing = await db.space.findFirst({ where: { id, userId } });
  if (!existing) throw new NotFoundError('Space');

  const settings = readSettings(existing.settings);
  if (input.sessionFields) settings.sessionFields = input.sessionFields;
  if (input.profile === null) delete settings.profile;
  else if (input.profile) {
    const cleaned = cleanProfile(input.profile);
    if (Object.keys(cleaned).length) settings.profile = cleaned;
    else delete settings.profile;
  }

  return db.space.update({
    where: { id },
    data: {
      name: input.name,
      domainKey: input.domainKey,
      settings: settings as unknown as Prisma.InputJsonValue,
    },
  });
}

/**
 * Deletes a space and everything in it. The caller must type the space's exact
 * name, so a stray click cannot do this. Notes and inbox items are only loosely
 * tied to a space in the schema (they survive without one), but here they go
 * too, and so do uploaded files, because "delete this space" means all of it.
 * Returns the space the app should open on next.
 */
export async function deleteSpace(userId: string, id: string, confirmName: string) {
  const space = await db.space.findFirst({ where: { id, userId } });
  if (!space) throw new NotFoundError('Space');
  if (confirmName.trim() !== space.name) throw new ValidationError('Type the space name exactly to confirm');

  await deleteFilesWhere({ userId, spaceId: id });
  await db.$transaction([
    db.note.deleteMany({ where: { userId, spaceId: id } }),
    db.inboxItem.deleteMany({ where: { userId, spaceId: id } }),
    db.space.delete({ where: { id } }),
  ]);

  const profile = await db.profile.findUnique({ where: { userId } });
  let defaultSpaceId = profile?.defaultSpaceId ?? null;
  if (!defaultSpaceId) {
    const next = await db.space.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true } });
    defaultSpaceId = next?.id ?? null;
    if (profile) await db.profile.update({ where: { userId }, data: { defaultSpaceId } });
  }
  return { defaultSpaceId };
}

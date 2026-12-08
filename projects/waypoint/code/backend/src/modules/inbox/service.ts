import type { ConceptKind, InboxStatus, Prisma, ResourceKind } from '@prisma/client';
import { db } from '../../db/client';
import { NotFoundError } from '../../lib/errors';
import { assertSpaceOwned } from '../spaces/service';
import { uniqueSlug } from '../concepts/service';
import { createResource } from '../resources/service';
import { createProject } from '../projects/service';

interface InboxProcessedTarget {
  type: string;
  id: string;
}

function extractFirstUrl(text: string): string | undefined {
  return text.match(/https?:\/\/\S+/)?.[0];
}

export interface CaptureInput {
  userId: string;
  body: string;
  spaceId?: string;
  url?: string;
  contextType?: string;
  contextId?: string;
}

export async function capture(input: CaptureInput) {
  await assertSpaceOwned(input.userId, input.spaceId);
  const url = input.url ?? extractFirstUrl(input.body);
  return db.inboxItem.create({
    data: {
      userId: input.userId,
      spaceId: input.spaceId,
      body: input.body,
      url,
      contextType: input.contextType,
      contextId: input.contextId,
    },
  });
}

export async function listInbox(userId: string, status: InboxStatus) {
  return db.inboxItem.findMany({ where: { userId, status }, orderBy: { createdAt: 'asc' } });
}

export async function getInboxItemOrThrow(userId: string, id: string) {
  const item = await db.inboxItem.findFirst({ where: { id, userId } });
  if (!item) throw new NotFoundError('Inbox item');
  return item;
}

function asProcessedTargets(value: unknown): InboxProcessedTarget[] {
  return Array.isArray(value) ? (value as InboxProcessedTarget[]) : [];
}

async function markProcessed(id: string, target: InboxProcessedTarget, existingProcessedInto: unknown) {
  const processedInto = [...asProcessedTargets(existingProcessedInto), target] as unknown as Prisma.InputJsonValue[];
  await db.inboxItem.update({
    where: { id },
    data: { status: 'processed', processedInto, processedAt: new Date() },
  });
}

/** Marks an inbox item as processed into something outside the inbox module (e.g. an AI proposal). */
export async function markInboxItemProcessed(userId: string, id: string, target: InboxProcessedTarget) {
  const item = await getInboxItemOrThrow(userId, id);
  await markProcessed(id, target, item.processedInto);
}

export async function convertToConcept(
  userId: string,
  id: string,
  input: { spaceId: string; title: string; kind: ConceptKind },
) {
  const item = await getInboxItemOrThrow(userId, id);
  await assertSpaceOwned(userId, input.spaceId);
  const concept = await db.concept.create({
    data: {
      userId,
      spaceId: input.spaceId,
      title: input.title,
      slug: await uniqueSlug(input.spaceId, input.title),
      kind: input.kind,
      summary: item.body,
      originType: 'inbox_item',
      originId: item.id,
    },
  });
  await markProcessed(id, { type: 'concept', id: concept.id }, item.processedInto);
  return concept;
}

export async function convertToNote(userId: string, id: string, input: { spaceId?: string; title: string }) {
  const item = await getInboxItemOrThrow(userId, id);
  await assertSpaceOwned(userId, input.spaceId);
  const note = await db.note.create({
    data: {
      userId,
      spaceId: input.spaceId,
      title: input.title || item.body.slice(0, 80),
      bodyMd: item.body,
      originType: 'inbox_item',
      originId: item.id,
    },
  });
  await markProcessed(id, { type: 'note', id: note.id }, item.processedInto);
  return note;
}

export async function convertToResource(
  userId: string,
  id: string,
  input: {
    spaceId: string;
    title: string;
    kind: ResourceKind;
    conceptIds: string[];
    projectIds: string[];
    goalIds: string[];
  },
) {
  const item = await getInboxItemOrThrow(userId, id);
  const resource = await createResource({
    userId,
    spaceId: input.spaceId,
    title: input.title,
    kind: input.kind,
    url: item.url ?? undefined,
    summary: item.body,
    status: 'to_explore',
    tags: [],
    conceptIds: input.conceptIds,
    projectIds: input.projectIds,
    goalIds: input.goalIds,
    originType: 'inbox_item',
    originId: item.id,
  });
  await markProcessed(id, { type: 'resource', id: resource.id }, item.processedInto);
  return resource;
}

export async function convertToProject(
  userId: string,
  id: string,
  input: { spaceId: string; title: string; nextStep?: string },
) {
  const item = await getInboxItemOrThrow(userId, id);
  const project = await createProject({
    userId,
    spaceId: input.spaceId,
    title: input.title,
    description: item.body === input.title ? undefined : item.body,
    status: 'idea',
    nextStep: input.nextStep,
    originType: 'inbox_item',
    originId: item.id,
  });
  await markProcessed(id, { type: 'project', id: project.id }, item.processedInto);
  return project;
}

export async function archiveInboxItem(userId: string, id: string) {
  await getInboxItemOrThrow(userId, id);
  await db.inboxItem.update({ where: { id }, data: { status: 'archived' } });
}

export async function deleteInboxItem(userId: string, id: string) {
  await getInboxItemOrThrow(userId, id);
  await db.inboxItem.delete({ where: { id } });
}

import type { AiProposal, Prisma, ProposalStatus } from '@prisma/client';
import { expandConceptTask } from '../../ai/tasks/expand-concept';
import { extractConceptsTask, MAX_SOURCE_CHARS, pickContextConcepts } from '../../ai/tasks/extract-concepts';
import { cleanStarterMap, starterMapTask, type CleanStats, type ExternalRefs, type MapNode } from '../../ai/tasks/starter-map';
import {
  cleanLinkSuggestions,
  MIN_CONCEPTS,
  suggestLinksTask,
  type ExistingLink,
  type LinkStats,
  type LinkSuggestion,
} from '../../ai/tasks/suggest-links';
import { markInboxItemProcessed } from '../inbox/service';
import { env } from '../../env';
import { htmlToText } from '../../lib/html-text';
import { safeFetch } from '../../lib/safe-fetch';
import { storage } from '../../storage';
import { extractPdfText } from '../../storage/pdf-text';
import { compilePack } from '../../packs/compile';
import { getPack, packForDomain } from '../../packs';
import { db } from '../../db/client';
import { AppError, ConflictError, NotFoundError } from '../../lib/errors';
import { slugify } from '../../lib/slug';
import { assertSpaceOwned } from '../spaces/service';
import { readProfile } from '../spaces/profile';
import { describeLearner } from '../../packs/personalize';
import { wouldCreateCycle } from '../concepts/graph';
import { gatherConceptContext } from './concept-context';
import { runTaskManual, type Manual, type PromptBundle } from './service';

class NothingNewError extends AppError {
  constructor() {
    super('The AI only suggested things you already have. Try describing something more specific.', 422, 'nothing_new');
  }
}

class TooFewConceptsError extends AppError {
  constructor() {
    super(`Link suggestions need at least ${MIN_CONCEPTS} concepts to work with. Add a few more first.`, 422, 'too_few_concepts');
  }
}

/** alias (x1, x2, ...) -> the concept it stood for when the model was asked. */
export type RefTable = Record<string, { id: string; title: string; kind: string }>;

export interface NodesPayload {
  nodes: MapNode[];
  stats: CleanStats;
  /** Present for extractions: existing concepts the nodes may connect to. */
  refs?: RefTable;
}

export interface LinksPayload {
  links: LinkSuggestion[];
  stats: LinkStats;
  refs: RefTable;
}

export function publicProposal(proposal: AiProposal) {
  return {
    id: proposal.id,
    spaceId: proposal.spaceId,
    task: proposal.task,
    status: proposal.status,
    input: proposal.input,
    payload: proposal.payload,
    appliedIds: proposal.appliedIds,
    provider: proposal.provider,
    model: proposal.model,
    createdAt: proposal.createdAt,
    resolvedAt: proposal.resolvedAt,
  };
}

async function getOwnedProposal(userId: string, id: string) {
  const proposal = await db.aiProposal.findFirst({ where: { id, userId } });
  if (!proposal) throw new NotFoundError('Proposal');
  return proposal;
}

/** What a propose call returns: a stored proposal, or (manual mode) the prompt to paste elsewhere. */
export type ProposeResult = ReturnType<typeof publicProposal> | { manualPrompt: PromptBundle };

export interface StarterMapRequest {
  manual?: Manual;
  spaceId: string;
  description: string;
  known?: string;
  interests?: string;
}

/** Asks the AI for a starter map and stores the cleaned result as a pending proposal. Nothing touches the map yet. */
export async function proposeStarterMap(userId: string, request: StarterMapRequest, signal?: AbortSignal) {
  await assertSpaceOwned(userId, request.spaceId);

  const [space, concepts, goals] = await Promise.all([
    db.space.findFirstOrThrow({ where: { id: request.spaceId, userId }, select: { name: true, domainKey: true, settings: true } }),
    db.concept.findMany({ where: { userId, spaceId: request.spaceId }, select: { title: true } }),
    db.goal.findMany({ where: { userId, spaceId: request.spaceId, status: 'active' }, select: { title: true }, take: 10 }),
  ]);
  const existingTitles = concepts.map((c) => c.title);
  const profile = readProfile(space.settings);

  const outcome = await runTaskManual(
    userId,
    starterMapTask,
    {
      description: request.description,
      known: request.known ?? profile?.known,
      interests: request.interests,
      learner: describeLearner(profile) || undefined,
      spaceName: space.name,
      domain: space.domainKey,
      existingTitles,
      goals: goals.map((g) => g.title),
      hints: packForDomain(space.domainKey)?.promptHints,
    },
    request.manual,
    signal,
  );
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  const result = outcome;

  const cleaned = cleanStarterMap(result.object, existingTitles);
  if (cleaned.nodes.length === 0) throw new NothingNewError();

  return storeProposal({
    userId,
    spaceId: request.spaceId,
    task: starterMapTask.name,
    input: { description: request.description, known: request.known ?? null, interests: request.interests ?? null },
    payload: cleaned,
    result,
  });
}

async function storeProposal(args: {
  userId: string;
  spaceId: string;
  task: string;
  input: Prisma.InputJsonValue;
  payload: NodesPayload | LinksPayload;
  result: { provider: string; model: string };
}) {
  const proposal = await db.aiProposal.create({
    data: {
      userId: args.userId,
      spaceId: args.spaceId,
      task: args.task,
      input: args.input,
      payload: args.payload as unknown as Prisma.InputJsonValue,
      provider: args.result.provider,
      model: args.result.model,
    },
  });
  return publicProposal(proposal);
}

export const PACK_TASK = 'pack_template';

/**
 * A pack's starter concepts as a pending proposal. It is the same shape as an
 * AI proposal, so it is reviewed, edited, applied and undone the same way, but
 * no model is involved and nothing is saved until the user accepts.
 */
export async function proposePackTemplate(userId: string, packKey: string, spaceId: string, moduleKeys: string[]) {
  await assertSpaceOwned(userId, spaceId);
  const pack = getPack(packKey);
  if (!pack) throw new NotFoundError('Pack');
  const known = new Set(pack.modules.map((m) => m.key));
  const unknown = moduleKeys.filter((k) => !known.has(k));
  if (unknown.length > 0) throw new AppError(`Unknown module: ${unknown.join(', ')}`, 400, 'unknown_module');

  const concepts = await db.concept.findMany({ where: { userId, spaceId }, select: { id: true, title: true, kind: true } });
  const byTitle = new Map(concepts.map((c) => [c.title.trim().replace(/\s+/g, ' ').toLowerCase(), c]));
  // A template item you already have isn't proposed again, but things that
  // build on it, or sit under it, connect to your existing concept. Those
  // become aliases (x1, x2, ...) in the same table extraction uses.
  const refs: RefTable = {};
  const aliasById = new Map<string, string>();
  const aliasOf = (c: { id: string; title: string; kind: string }) => {
    let name = aliasById.get(c.id);
    if (!name) {
      name = `x${Object.keys(refs).length + 1}`;
      refs[name] = { id: c.id, title: c.title, kind: c.kind };
      aliasById.set(c.id, name);
    }
    return name;
  };
  const lookup = (title: string) => byTitle.get(title.trim().replace(/\s+/g, ' ').toLowerCase());

  // Prerequisites in modules you did not choose still connect, if you already have them.
  const all = compilePack(pack, moduleKeys, (title) => {
    const existing = lookup(title);
    return existing ? aliasOf(existing) : undefined;
  });

  const alias = new Map<string, string>();
  const matched = new Set<string>();
  for (const node of all) {
    const existing = lookup(node.title);
    if (!existing) continue;
    alias.set(node.ref, aliasOf(existing));
    matched.add(node.ref);
  }

  const remaining = all
    .filter((n) => !matched.has(n.ref))
    .map((n) => ({
      ...n,
      buildsOn: n.buildsOn.map((r) => alias.get(r) ?? r),
      parentRef: n.parentRef ? (alias.get(n.parentRef) ?? n.parentRef) : n.parentRef,
    }));

  // A new module area whose every item already exists would be added empty.
  const childrenBefore = new Map<string, number>();
  for (const n of all) if (n.parentRef) childrenBefore.set(n.parentRef, (childrenBefore.get(n.parentRef) ?? 0) + 1);
  const childrenNow = new Map<string, number>();
  for (const n of remaining) if (n.parentRef) childrenNow.set(n.parentRef, (childrenNow.get(n.parentRef) ?? 0) + 1);
  const nodes = remaining.filter((n) => !(n.kind === 'area' && (childrenBefore.get(n.ref) ?? 0) > 0 && !childrenNow.get(n.ref)));

  const external: ExternalRefs = new Map(Object.entries(refs).map(([name, c]) => [name, { kind: c.kind }]));
  const cleaned = cleanStarterMap({ nodes }, concepts.map((c) => c.title), external);
  cleaned.stats.skippedExisting += matched.size;
  if (cleaned.nodes.length === 0) {
    throw new AppError('Everything in those modules is already in your map.', 422, 'nothing_new');
  }

  return storeProposal({
    userId,
    spaceId,
    task: PACK_TASK,
    input: { pack: pack.key, modules: moduleKeys },
    payload: { ...cleaned, refs },
    result: { provider: `${pack.name} template`, model: pack.key },
  });
}

export interface ExtractionRequest {
  manual?: Manual;
  spaceId: string;
  inboxItemId?: string;
  noteId?: string;
  fileId?: string;
  url?: string;
  text?: string;
}

async function loadSource(userId: string, request: ExtractionRequest): Promise<{ text: string; source: { type: string; id?: string; name?: string; url?: string } }> {
  if (request.inboxItemId) {
    const item = await db.inboxItem.findFirst({ where: { id: request.inboxItemId, userId } });
    if (!item) throw new NotFoundError('Inbox item');
    return { text: [item.body, item.url].filter(Boolean).join('\n'), source: { type: 'inbox', id: item.id } };
  }
  if (request.noteId) {
    const note = await db.note.findFirst({ where: { id: request.noteId, userId } });
    if (!note) throw new NotFoundError('Note');
    return { text: [note.title, note.bodyMd].filter(Boolean).join('\n\n'), source: { type: 'note', id: note.id } };
  }
  if (request.fileId) {
    const file = await db.storedFile.findFirst({ where: { id: request.fileId, userId } });
    if (!file) throw new NotFoundError('File');
    if (file.kind !== 'pdf') throw new AppError('Only PDFs can be read for concepts. Audio cannot be transcribed here.', 400, 'unsupported_source');
    const bytes = await storage.read(file.storageKey).catch(() => {
      throw new AppError('This file is no longer on the server.', 410, 'file_missing');
    });
    const { text } = await extractPdfText(bytes);
    return { text: `${file.name}\n\n${text}`, source: { type: 'file', id: file.id, name: file.name } };
  }
  if (request.url) {
    const page = await safeFetch(request.url, { allowPrivate: env.ALLOW_PRIVATE_FETCH });
    if (/^application\/pdf/i.test(page.contentType)) {
      const { text } = await extractPdfText(page.body);
      return { text, source: { type: 'url', url: page.finalUrl } };
    }
    const html = page.body.toString('utf8');
    const { title, text } = /^text\/plain/i.test(page.contentType) ? { title: '', text: html } : htmlToText(html);
    return { text: [title, text].filter(Boolean).join('\n\n'), source: { type: 'url', url: page.finalUrl } };
  }
  return { text: request.text ?? '', source: { type: 'text' } };
}

/** Proposes concepts (and how they connect to what you already have) from text you saved. */
export async function proposeExtraction(userId: string, request: ExtractionRequest, signal?: AbortSignal) {
  await assertSpaceOwned(userId, request.spaceId);
  const { text: fullText, source } = await loadSource(userId, request);
  if (fullText.trim().length < 20) throw new AppError('There is not enough text here to extract concepts from.', 422, 'too_little_text');
  const truncated = fullText.length > MAX_SOURCE_CHARS;
  const text = fullText.slice(0, MAX_SOURCE_CHARS);

  const [space, concepts] = await Promise.all([
    db.space.findFirstOrThrow({ where: { id: request.spaceId, userId }, select: { name: true, domainKey: true } }),
    db.concept.findMany({ where: { userId, spaceId: request.spaceId }, select: { id: true, title: true, kind: true, updatedAt: true } }),
  ]);

  const shown = pickContextConcepts(concepts, text);
  const refs: RefTable = {};
  shown.forEach((c, i) => (refs[`x${i + 1}`] = { id: c.id, title: c.title, kind: c.kind }));

  const outcome = await runTaskManual(
    userId,
    extractConceptsTask,
    {
      text,
      truncated,
      spaceName: space.name,
      domain: space.domainKey,
      context: Object.entries(refs).map(([alias, c]) => ({ alias, title: c.title, kind: c.kind })),
      hints: packForDomain(space.domainKey)?.promptHints,
    },
    request.manual,
    signal,
  );
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  const result = outcome;

  const external: ExternalRefs = new Map(Object.entries(refs).map(([alias, c]) => [alias, { kind: c.kind }]));
  const cleaned = cleanStarterMap(result.object, concepts.map((c) => c.title), external);
  if (cleaned.nodes.length === 0) {
    throw new AppError('Nothing new to add from this text. Everything in it is already in your map, or it has no learnable concepts.', 422, 'nothing_new');
  }

  return storeProposal({
    userId,
    spaceId: request.spaceId,
    task: extractConceptsTask.name,
    input: { source, characters: fullText.length, truncated },
    payload: { ...cleaned, refs },
    result,
  });
}

export interface ExpansionRequest {
  conceptId: string;
  manual?: Manual;
}

/**
 * Proposes smaller topics around one you already have: things you need first, and things that build
 * on it. The model is shown only that topic and a few neighbours (x1 is always the topic itself),
 * and the answer is reviewed, edited, applied and undone like any other proposal.
 */
export async function proposeExpansion(userId: string, request: ExpansionRequest, signal?: AbortSignal) {
  const gathered = await gatherConceptContext(userId, request.conceptId);
  const titles = await db.concept.findMany({ where: { userId, spaceId: gathered.spaceId }, select: { title: true } });

  const refs: RefTable = { x1: { id: gathered.conceptId, title: gathered.context.title, kind: gathered.context.kind } };
  gathered.neighbours.forEach((c, i) => (refs[`x${i + 2}`] = { id: c.id, title: c.title, kind: c.kind }));

  const outcome = await runTaskManual(
    userId,
    expandConceptTask,
    { context: gathered.context, refs: Object.entries(refs).map(([alias, c]) => ({ alias, title: c.title, kind: c.kind })), existingTitles: titles.map((t) => t.title) },
    request.manual,
    signal,
  );
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  const result = outcome;

  const external: ExternalRefs = new Map(Object.entries(refs).map(([alias, c]) => [alias, { kind: c.kind }]));
  const cleaned = cleanStarterMap(result.object, titles.map((t) => t.title), external);
  if (cleaned.nodes.length === 0) throw new NothingNewError();

  return storeProposal({
    userId,
    spaceId: gathered.spaceId,
    task: expandConceptTask.name,
    input: { conceptId: gathered.conceptId },
    payload: { ...cleaned, refs },
    result,
  });
}

const MAX_LINK_CONTEXT = 150;

/** Proposes missing links between concepts that already exist. */
export async function proposeLinks(userId: string, spaceId: string, manual?: Manual, signal?: AbortSignal): Promise<ProposeResult> {
  await assertSpaceOwned(userId, spaceId);

  const [space, concepts] = await Promise.all([
    db.space.findFirstOrThrow({ where: { id: spaceId, userId }, select: { name: true } }),
    db.concept.findMany({
      where: { userId, spaceId },
      select: { id: true, title: true, kind: true },
      orderBy: [{ lastEngagedAt: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
      take: MAX_LINK_CONTEXT,
    }),
  ]);
  if (concepts.filter((c) => c.kind !== 'area').length < MIN_CONCEPTS) throw new TooFewConceptsError();

  const refs: RefTable = {};
  const aliasById = new Map<string, string>();
  concepts.forEach((c, i) => {
    refs[`x${i + 1}`] = { id: c.id, title: c.title, kind: c.kind };
    aliasById.set(c.id, `x${i + 1}`);
  });

  const stored = await db.conceptLink.findMany({
    where: { userId, fromConceptId: { in: [...aliasById.keys()] }, toConceptId: { in: [...aliasById.keys()] } },
    select: { fromConceptId: true, toConceptId: true, type: true },
  });
  const existing: ExistingLink[] = stored.map((l) => ({ from: aliasById.get(l.fromConceptId)!, to: aliasById.get(l.toConceptId)!, type: l.type }));

  const outcome = await runTaskManual(
    userId,
    suggestLinksTask,
    {
      spaceName: space.name,
      concepts: Object.entries(refs).map(([alias, c]) => ({ alias, title: c.title, kind: c.kind })),
      existing,
    },
    manual,
    signal,
  );
  if (outcome.kind === 'prompt') return { manualPrompt: outcome.bundle };
  const result = outcome;

  const known = new Map(Object.entries(refs).map(([alias, c]) => [alias, { kind: c.kind }]));
  const cleaned = cleanLinkSuggestions(result.object.links, known, existing);
  if (cleaned.links.length === 0) {
    throw new AppError('The AI found no new links worth suggesting. Your map is already well connected, or try again after adding more.', 422, 'nothing_new');
  }

  return storeProposal({ userId, spaceId, task: suggestLinksTask.name, input: {}, payload: { ...cleaned, refs }, result });
}

export async function listProposals(userId: string, spaceId: string, status?: ProposalStatus) {
  const rows = await db.aiProposal.findMany({
    where: { userId, spaceId, status },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return rows.map(publicProposal);
}

export async function getProposal(userId: string, id: string) {
  return publicProposal(await getOwnedProposal(userId, id));
}

export async function rejectProposal(userId: string, id: string) {
  const proposal = await getOwnedProposal(userId, id);
  if (proposal.status !== 'pending') throw new ConflictError('This proposal has already been resolved');
  return publicProposal(await db.aiProposal.update({ where: { id }, data: { status: 'rejected', resolvedAt: new Date() } }));
}

/** A slug unique among the space's existing slugs and the ones handed out in this batch. */
function takeSlug(title: string, taken: Set<string>): string {
  const base = slugify(title) || 'concept';
  let slug = base;
  for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}

/**
 * Applies the user's reviewed version of a node proposal (a starter map or
 * an extraction). `nodes` comes from the browser (edited, trimmed) so it is
 * cleaned again against the concepts that exist right now: edits can't
 * introduce duplicates or prerequisite cycles. Everything is created in one
 * transaction, or nothing is.
 */
export async function applyNodes(userId: string, id: string, nodes: MapNode[]) {
  const proposal = await getOwnedProposal(userId, id);
  if (proposal.status !== 'pending') throw new ConflictError('This proposal has already been resolved');
  if (![starterMapTask.name, extractConceptsTask.name, expandConceptTask.name, PACK_TASK].includes(proposal.task)) {
    throw new ConflictError('This proposal does not contain concepts');
  }
  const payload = proposal.payload as unknown as NodesPayload;

  const applied = await db.$transaction(async (tx) => {
    const existing = await tx.concept.findMany({ where: { userId, spaceId: proposal.spaceId }, select: { id: true, title: true, slug: true, kind: true } });

    // Existing concepts an extraction may attach to: only those that still exist.
    const stillThere = new Map(existing.map((c) => [c.id, c]));
    const idByRef = new Map<string, string>();
    const external: ExternalRefs = new Map();
    for (const [alias, ref] of Object.entries(payload.refs ?? {})) {
      const concept = stillThere.get(ref.id);
      if (concept) {
        idByRef.set(alias, concept.id);
        external.set(alias, { kind: concept.kind });
      }
    }

    const { nodes: cleaned, stats } = cleanStarterMap({ nodes }, existing.map((c) => c.title), external);
    if (cleaned.length === 0) throw new NothingNewError();

    const takenSlugs = new Set(existing.map((c) => c.slug));
    const createdIds: string[] = [];

    // Areas first so children can point at them; order within each group is kept.
    for (const node of [...cleaned.filter((n) => n.kind === 'area'), ...cleaned.filter((n) => n.kind !== 'area')]) {
      const concept = await tx.concept.create({
        data: {
          userId,
          spaceId: proposal.spaceId,
          title: node.title,
          slug: takeSlug(node.title, takenSlugs),
          kind: node.kind,
          summary: node.summary,
          module: node.module,
          status: node.alreadyKnown ? 'comfortable' : undefined,
          source: 'ai',
          originType: 'proposal',
          originId: proposal.id,
        },
      });
      idByRef.set(node.ref, concept.id);
      createdIds.push(concept.id);
    }

    const links: Array<{ userId: string; fromConceptId: string; toConceptId: string; type: 'part_of' | 'builds_on'; source: 'ai' }> = [];
    for (const node of cleaned) {
      const from = idByRef.get(node.ref)!;
      if (node.parentRef) links.push({ userId, fromConceptId: from, toConceptId: idByRef.get(node.parentRef)!, type: 'part_of', source: 'ai' });
      for (const ref of node.buildsOn) links.push({ userId, fromConceptId: from, toConceptId: idByRef.get(ref)!, type: 'builds_on', source: 'ai' });
    }
    const createdLinks = await Promise.all(links.map((data) => tx.conceptLink.create({ data, select: { id: true } })));

    const linkIds = createdLinks.map((l) => l.id);

    // "This new topic is needed first by an existing one": an existing topic gains a prerequisite. Checked
    // against the real graph, so a suggestion can never close a loop.
    for (const node of cleaned) {
      const newId = idByRef.get(node.ref)!;
      for (const alias of node.neededFor ?? []) {
        const existingId = idByRef.get(alias);
        if (!existingId) continue;
        if (await wouldCreateCycle(tx, userId, 'builds_on', existingId, newId)) {
          stats.droppedLinks += 1;
          continue;
        }
        const link = await tx.conceptLink.create({ data: { userId, fromConceptId: existingId, toConceptId: newId, type: 'builds_on', source: 'ai' }, select: { id: true } });
        linkIds.push(link.id);
      }
    }
    await tx.aiProposal.update({
      where: { id },
      data: { status: 'applied', resolvedAt: new Date(), appliedIds: { conceptIds: createdIds, linkIds } },
    });

    return { conceptsCreated: createdIds.length, linksCreated: linkIds.length, skipped: stats };
  });

  // Provenance: a captured thought that became concepts is no longer waiting in the inbox.
  const source = (proposal.input as { source?: { type?: string; id?: string } }).source;
  if (source?.type === 'inbox' && source.id) {
    await markInboxItemProcessed(userId, source.id, { type: 'proposal', id: proposal.id }).catch(() => undefined);
  }
  return applied;
}

/** Applies the links the user kept (re-checked against the graph as it is now). */
export async function applyLinks(userId: string, id: string, chosen: LinkSuggestion[]) {
  const proposal = await getOwnedProposal(userId, id);
  if (proposal.status !== 'pending') throw new ConflictError('This proposal has already been resolved');
  if (proposal.task !== suggestLinksTask.name) throw new ConflictError('This proposal does not contain links');
  const payload = proposal.payload as unknown as LinksPayload;

  return db.$transaction(async (tx) => {
    const concepts = await tx.concept.findMany({
      where: { userId, spaceId: proposal.spaceId, id: { in: Object.values(payload.refs).map((r) => r.id) } },
      select: { id: true, kind: true },
    });
    const kindById = new Map(concepts.map((c) => [c.id, c.kind]));

    const idByAlias = new Map<string, string>();
    const known = new Map<string, { kind: string }>();
    for (const [alias, ref] of Object.entries(payload.refs)) {
      if (kindById.has(ref.id)) {
        idByAlias.set(alias, ref.id);
        known.set(alias, { kind: kindById.get(ref.id)! });
      }
    }
    const aliasById = new Map([...idByAlias].map(([alias, conceptId]) => [conceptId, alias]));

    const stored = await tx.conceptLink.findMany({
      where: { userId, fromConceptId: { in: [...aliasById.keys()] }, toConceptId: { in: [...aliasById.keys()] } },
      select: { fromConceptId: true, toConceptId: true, type: true },
    });
    const existing: ExistingLink[] = stored.map((l) => ({ from: aliasById.get(l.fromConceptId)!, to: aliasById.get(l.toConceptId)!, type: l.type }));

    const { links, stats } = cleanLinkSuggestions(chosen, known, existing);
    if (links.length === 0) throw new AppError('Those links already exist or are no longer valid.', 422, 'nothing_new');

    const created = await Promise.all(
      links.map((l) =>
        tx.conceptLink.create({
          data: { userId, fromConceptId: idByAlias.get(l.from)!, toConceptId: idByAlias.get(l.to)!, type: l.type, source: 'ai', note: l.reason || undefined },
          select: { id: true },
        }),
      ),
    );

    await tx.aiProposal.update({
      where: { id },
      data: { status: 'applied', resolvedAt: new Date(), appliedIds: { linkIds: created.map((l) => l.id) } },
    });
    return { linksCreated: created.length, skipped: stats };
  });
}

/**
 * Removes what an applied proposal created. A concept is kept if the user
 * has since done anything with it (a session, or a project, goal, resource
 * or creation that uses it), so undo never destroys real work. Links from a
 * link-suggestion proposal are simply removed.
 */
export async function undoProposal(userId: string, id: string) {
  const proposal = await getOwnedProposal(userId, id);
  if (proposal.status !== 'applied') throw new ConflictError('Only an applied proposal can be undone');
  const applied = proposal.appliedIds as { conceptIds?: string[]; linkIds?: string[] };

  if (proposal.task === suggestLinksTask.name) {
    const [removed] = await db.$transaction([
      db.conceptLink.deleteMany({ where: { userId, id: { in: applied.linkIds ?? [] } } }),
      db.aiProposal.update({ where: { id }, data: { status: 'undone', resolvedAt: new Date() } }),
    ]);
    return { removed: removed.count, kept: 0 };
  }

  const conceptIds = applied.conceptIds ?? [];
  const candidates = await db.concept.findMany({
    where: { userId, id: { in: conceptIds } },
    select: {
      id: true,
      engagementCount: true,
      _count: { select: { projectConcepts: true, goalConcepts: true, resourceConcepts: true, creationConcepts: true, sessionConcepts: true } },
    },
  });

  const used = (c: (typeof candidates)[number]) => c.engagementCount > 0 || Object.values(c._count).some((n) => n > 0);
  const removable = candidates.filter((c) => !used(c)).map((c) => c.id);

  await db.$transaction([
    db.concept.deleteMany({ where: { userId, id: { in: removable } } }),
    db.aiProposal.update({ where: { id }, data: { status: 'undone', resolvedAt: new Date() } }),
  ]);

  return { removed: removable.length, kept: candidates.length - removable.length };
}

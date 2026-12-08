import type { ActivityType } from '@prisma/client';

/**
 * Personal context: what the user says matters *right now*. Items expire on
 * their own and never turn into long-term memory unless the user converts
 * them. This module is pure: it decides which concepts and projects an item
 * points at, and what the engine should do about each kind.
 * See IMPLEMENTATION_PLAN.md §15.
 */

export type ContextKind = 'focus' | 'avoid' | 'curious' | 'priority';

export interface ContextItemLite {
  id: string;
  kind: ContextKind;
  text: string;
  refType: 'concept' | 'project' | 'area' | null;
  refId: string | null;
}

export interface ContextConcept {
  id: string;
  title: string;
  summary: string | null;
}

export interface ContextProject {
  id: string;
  conceptIds: string[];
}

export const DEFAULT_EXPIRY_DAYS: Record<ContextKind, number> = { focus: 14, avoid: 14, curious: 21, priority: 7 };

export function defaultExpiry(kind: ContextKind, now: Date = new Date()): Date {
  return new Date(now.getTime() + DEFAULT_EXPIRY_DAYS[kind] * 24 * 60 * 60 * 1000);
}

/** An item is active until it is cleared or its expiry passes. */
export function isActive(item: { clearedAt: Date | null; expiresAt: Date | null }, now: Date = new Date()): boolean {
  return item.clearedAt === null && (item.expiresAt === null || item.expiresAt.getTime() > now.getTime());
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'about', 'this', 'that', 'long', 'some', 'more', 'less', 'from', 'into', 'over',
  'week', 'month', 'today', 'work', 'working', 'learn', 'learning', 'practice', 'practise', 'study', 'studying',
  'reading', 'read', 'avoid', 'focus', 'want', 'need', 'should', 'just', 'only', 'stuff', 'things', 'thing',
]);

/** Lowercase word stems worth matching on: no short words, no filler, trailing "s" folded. */
export function significantWords(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []) {
    if (STOPWORDS.has(raw)) continue;
    out.add(raw.length > 4 && raw.endsWith('s') ? raw.slice(0, -1) : raw);
  }
  return out;
}

/** Free text matches a concept when they share a significant word. Titles count more than summaries; both count. */
export function textMatches(text: string, concept: ContextConcept): boolean {
  const wanted = significantWords(text);
  if (wanted.size === 0) return false;
  const haystack = significantWords(`${concept.title} ${concept.summary ?? ''}`);
  return [...wanted].some((w) => haystack.has(w));
}

const ACTIVITY_TYPES: ActivityType[] = ['learn', 'practice', 'explore', 'create', 'review', 'analyze', 'experiment', 'apply'];

/** "avoid review this week" names an activity type outright; those are hard-filtered as types. */
export function typesNamedIn(text: string): ActivityType[] {
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  return ACTIVITY_TYPES.filter((t) => words.has(t));
}

export interface ContextEffects {
  focusConcepts: Map<string, string>;
  priorityConcepts: Map<string, string>;
  curiousConcepts: Map<string, string>;
  avoidConcepts: Set<string>;
  avoidTypes: Set<ActivityType>;
  focusProjects: Map<string, string>;
  priorityProjects: Map<string, string>;
  avoidProjects: Set<string>;
}

/**
 * Resolves each active item to the concepts and projects it affects:
 *  - a concept ref affects that concept; an area ref also affects everything filed under it
 *  - a project ref affects the project and the concepts it uses
 *  - free text affects concepts it shares a significant word with
 * `parentArea` maps a concept to the area it sits under (part_of).
 */
export function resolveContext(
  items: ContextItemLite[],
  concepts: ContextConcept[],
  projects: ContextProject[],
  parentArea: Map<string, string>,
): ContextEffects {
  const effects: ContextEffects = {
    focusConcepts: new Map(),
    priorityConcepts: new Map(),
    curiousConcepts: new Map(),
    avoidConcepts: new Set(),
    avoidTypes: new Set(),
    focusProjects: new Map(),
    priorityProjects: new Map(),
    avoidProjects: new Set(),
  };

  for (const item of items) {
    const matched = new Set<string>();
    const matchedProjects = new Set<string>();

    if ((item.refType === 'concept' || item.refType === 'area') && item.refId) {
      matched.add(item.refId);
      for (const [child, area] of parentArea) if (area === item.refId) matched.add(child);
    } else if (item.refType === 'project' && item.refId) {
      matchedProjects.add(item.refId);
      for (const id of projects.find((p) => p.id === item.refId)?.conceptIds ?? []) matched.add(id);
    } else {
      for (const concept of concepts) if (textMatches(item.text, concept)) matched.add(concept.id);
    }

    switch (item.kind) {
      case 'focus':
        for (const id of matched) if (!effects.focusConcepts.has(id)) effects.focusConcepts.set(id, item.text);
        for (const id of matchedProjects) if (!effects.focusProjects.has(id)) effects.focusProjects.set(id, item.text);
        break;
      case 'priority':
        for (const id of matched) if (!effects.priorityConcepts.has(id)) effects.priorityConcepts.set(id, item.text);
        for (const id of matchedProjects) if (!effects.priorityProjects.has(id)) effects.priorityProjects.set(id, item.text);
        break;
      case 'curious':
        for (const id of matched) if (!effects.curiousConcepts.has(id)) effects.curiousConcepts.set(id, item.text);
        break;
      case 'avoid':
        for (const id of matched) effects.avoidConcepts.add(id);
        for (const id of matchedProjects) effects.avoidProjects.add(id);
        for (const type of typesNamedIn(item.text)) effects.avoidTypes.add(type);
        break;
    }
  }
  return effects;
}

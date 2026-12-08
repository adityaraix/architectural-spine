import type { Concept, ConceptLink, Project, ProjectConcept } from '@prisma/client';
import { daysAgo } from '../lib/dates';
import type { ContextEffects } from './context';
import type { EngineState } from './state';
import type { ScoredCandidate } from './types';

let counter = 0;
const id = (prefix: string) => `${prefix}-${(counter += 1)}`;

export function makeConcept(overrides: Partial<Concept> = {}): Concept {
  const now = new Date();
  return {
    id: id('concept'),
    userId: 'user-1',
    spaceId: 'space-1',
    title: 'Concept',
    slug: 'concept',
    kind: 'concept',
    summary: null,
    bodyMd: null,
    status: null,
    starred: false,
    module: null,
    source: 'user',
    originType: null,
    originId: null,
    lastEngagedAt: null,
    engagementCount: 0,
    lastFeeling: null,
    lastSessionKind: null,
    metadata: {},
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as Concept;
}

export function makeLink(from: Concept, to: Concept, type: ConceptLink['type']): ConceptLink {
  return {
    id: id('link'),
    userId: 'user-1',
    fromConceptId: from.id,
    toConceptId: to.id,
    type,
    note: null,
    source: 'user',
    createdAt: new Date(),
  } as ConceptLink;
}

export function makeProject(
  overrides: Partial<Project> = {},
  concepts: Array<{ concept: Concept; role: ProjectConcept['role'] }> = [],
): Project & { projectConcepts: ProjectConcept[] } {
  const projectId = id('project');
  return {
    id: projectId,
    userId: 'user-1',
    spaceId: 'space-1',
    title: 'Project',
    status: 'active',
    nextStep: null,
    ...overrides,
    projectConcepts: concepts.map(({ concept, role }) => ({ projectId, conceptId: concept.id, role }) as ProjectConcept),
  } as Project & { projectConcepts: ProjectConcept[] };
}

export function emptyContext(): ContextEffects {
  return {
    focusConcepts: new Map(),
    priorityConcepts: new Map(),
    curiousConcepts: new Map(),
    avoidConcepts: new Set(),
    avoidTypes: new Set(),
    focusProjects: new Map(),
    priorityProjects: new Map(),
    avoidProjects: new Set(),
  };
}

export function makeState(overrides: Partial<EngineState> = {}): EngineState {
  const concepts = overrides.concepts ?? [];
  const links = overrides.links ?? [];
  const parentArea = new Map<string, string>();
  for (const link of links) if (link.type === 'part_of') parentArea.set(link.fromConceptId, link.toConceptId);
  return {
    concepts,
    links,
    activeProjects: [],
    recentSessionCounts: new Map(),
    sessionHistory: new Map(),
    kindStats: new Map(),
    recentMinutesByKind: new Map(),
    parentArea,
    goalByConcept: new Map(),
    goalByProject: new Map(),
    openResourceCounts: new Map(),
    context: emptyContext(),
    recentFatigue: new Map(),
    recentlyShownKeys: new Set(),
    blockedConceptIds: new Set(),
    alreadyKnownIds: new Set(),
    feedbackEvents: [],
    skipsByType: new Map(),
    kindCounts: new Map(),
    profile: undefined,
    ...overrides,
  };
}

export const engaged = (daysSince: number, count = 1, extra: Partial<Concept> = {}): Partial<Concept> => ({
  lastEngagedAt: daysAgo(daysSince),
  engagementCount: count,
  ...extra,
});

export function toScored(partial: Partial<ScoredCandidate> & Pick<ScoredCandidate, 'key' | 'type'>): ScoredCandidate {
  return {
    tier: 'useful',
    conceptIds: [],
    title: partial.key,
    reason: '',
    estimatedMinutes: 15,
    terms: {},
    score: 0,
    selected: false,
    ...partial,
  };
}

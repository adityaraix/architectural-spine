import type { Project, ProjectConceptRole, ProjectStatus, ResourceKind, SessionKind } from '@/types/api';

/** Plain-language labels for values the data model stores as codes. Unknown values fall back to the raw text. */
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  idea: 'Idea',
  active: 'In progress',
  paused: 'On hold',
  finished: 'Finished',
  archived: 'Archived',
};
export const PROJECT_STATUS_ORDER: ProjectStatus[] = ['active', 'idea', 'paused', 'finished', 'archived'];

export const CONCEPT_ROLE_LABEL: Record<ProjectConceptRole, string> = {
  uses: 'Uses',
  learning_for: 'Learning for',
};

export const SESSION_KIND_LABEL: Record<SessionKind, string> = {
  learn: 'Learn',
  practice: 'Practice',
  explore: 'Explore',
  create: 'Create',
  review: 'Review',
  analyze: 'Analyse',
  experiment: 'Experiment',
  apply: 'Apply',
};

export const RESOURCE_KIND_LABEL: Record<ResourceKind, string> = {
  url: 'Link',
  youtube: 'Video',
  article: 'Article',
  book: 'Book',
  course: 'Course',
  song: 'Song',
  artist: 'Artist',
  other: 'Other',
};

const pick = (map: Record<string, string>, value: string) => map[value] ?? value;
export const projectStatusLabel = (v: string) => pick(PROJECT_STATUS_LABEL, v);
export const conceptRoleLabel = (v: string) => pick(CONCEPT_ROLE_LABEL, v);
export const sessionKindLabel = (v: string) => pick(SESSION_KIND_LABEL, v);
export const resourceKindLabel = (v: string) => pick(RESOURCE_KIND_LABEL, v);

export interface ProjectGroups {
  /** Being worked on now. */
  active: Project[];
  /** Ideas and paused projects. */
  waiting: Project[];
  /** Finished and archived. */
  done: Project[];
}

/** Splits projects by status, keeping the incoming order inside each group. */
export function groupProjects(projects: Project[]): ProjectGroups {
  const groups: ProjectGroups = { active: [], waiting: [], done: [] };
  for (const p of projects) {
    if (p.status === 'active') groups.active.push(p);
    else if (p.status === 'idea' || p.status === 'paused') groups.waiting.push(p);
    else groups.done.push(p);
  }
  return groups;
}

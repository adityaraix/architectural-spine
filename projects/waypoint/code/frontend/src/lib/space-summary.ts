import type { SpaceSummary } from '@/types/api';

type Counts = SpaceSummary['counts'];

const LABELS: Array<[keyof Counts, string, string]> = [
  ['topics', 'topic', 'topics'],
  ['notes', 'note', 'notes'],
  ['sessions', 'session', 'sessions'],
  ['resources', 'resource', 'resources'],
  ['projects', 'project', 'projects'],
  ['files', 'file', 'files'],
];

/** "12 topics · 3 notes", listing only what is there. */
export function describeCounts(counts: Counts): string {
  const parts = LABELS.filter(([key]) => counts[key] > 0).map(([key, one, many]) => `${counts[key]} ${counts[key] === 1 ? one : many}`);
  return parts.length ? parts.join(' · ') : 'Nothing in it yet';
}

/** True when nothing has been added to the space, so deleting it loses nothing. */
export function isEmptySpace(counts: Counts): boolean {
  return LABELS.every(([key]) => counts[key] === 0);
}

/** What deleting this space would lose, in a sentence for the confirmation. */
export function lossWarning(counts: Counts): string {
  return isEmptySpace(counts) ? 'It is empty, so nothing will be lost.' : `This will permanently remove ${describeCounts(counts)}.`;
}

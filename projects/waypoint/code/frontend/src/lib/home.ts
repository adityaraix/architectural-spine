import type { Concept, PracticeSession, SessionKind } from '@/types/api';

/** Plain-language verbs for what was logged. The person sees "Practised Open chords", never a record type. */
const VERB: Record<SessionKind, string> = {
  learn: 'Learned',
  practice: 'Practised',
  explore: 'Explored',
  create: 'Made something with',
  review: 'Reviewed',
  analyze: 'Analysed',
  experiment: 'Experimented with',
  apply: 'Applied',
};

export interface SessionLine {
  verb: string;
  /** The topics it was about, or a neutral phrase when none were linked. */
  subject: string;
  minutes: number;
}

/** One readable line for a logged session. */
export function describeSession(session: Pick<PracticeSession, 'kind' | 'minutes' | 'sessionConcepts'>): SessionLine {
  const titles = (session.sessionConcepts ?? []).map((sc) => sc.concept.title);
  const subject = titles.length === 0 ? 'a session' : titles.length <= 2 ? titles.join(' and ') : `${titles[0]} and ${titles.length - 1} more`;
  return { verb: VERB[session.kind] ?? 'Worked on', subject, minutes: session.minutes };
}

/** "Today", "Yesterday", "3 days ago", then a short date. Calendar days in the person's own time zone. */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(then)) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export interface TopicProgress {
  total: number;
  /** Topics with any status beyond "new", or that have been worked on at all. */
  started: number;
  exploring: number;
  practicing: number;
  comfortable: number;
  fresh: number;
}

/** How far along the topics in a space are, from the labels the person set and the work they logged. Areas are containers, not topics. */
export function topicProgress(concepts: Array<Pick<Concept, 'kind' | 'status' | 'engagementCount'>>): TopicProgress {
  const topics = concepts.filter((c) => c.kind !== 'area');
  const result: TopicProgress = { total: topics.length, started: 0, exploring: 0, practicing: 0, comfortable: 0, fresh: 0 };
  for (const topic of topics) {
    if (topic.status === 'exploring') result.exploring += 1;
    else if (topic.status === 'practicing') result.practicing += 1;
    else if (topic.status === 'comfortable') result.comfortable += 1;
    else result.fresh += 1;
    if ((topic.status && topic.status !== 'new') || topic.engagementCount > 0) result.started += 1;
  }
  return result;
}

/** A short sentence: "3 practising · 2 exploring", listing only what is there. */
export function describeProgress(progress: TopicProgress): string {
  if (progress.total === 0) return 'No topics yet';
  const parts: string[] = [];
  if (progress.comfortable) parts.push(`${progress.comfortable} comfortable`);
  if (progress.practicing) parts.push(`${progress.practicing} practising`);
  if (progress.exploring) parts.push(`${progress.exploring} exploring`);
  if (parts.length === 0) return `${progress.total} ${progress.total === 1 ? 'topic' : 'topics'} to start`;
  return parts.join(' · ');
}

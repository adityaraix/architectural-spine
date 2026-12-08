import type { Activity, TodayResponse } from '@/types/api';

const LABEL: Record<Activity['type'], string> = {
  learn: 'Learn',
  review: 'Review',
  practice: 'Practise',
  explore: 'Explore',
  create: 'Create',
  analyze: 'Analyse',
  experiment: 'Experiment',
  apply: 'Apply',
};

export function typeLabel(type: Activity['type']): string {
  return LABEL[type];
}

/** Where "start" should take the person: reading types to the topic's lesson, doing types to its practice. Null when there is no topic. */
export function startTarget(activity: Pick<Activity, 'type' | 'activityConcepts'>): { label: string; href: string } | null {
  const id = activity.activityConcepts[0]?.concept.id;
  if (!id) return null;
  return ['learn', 'explore', 'review'].includes(activity.type) ? { label: 'Start learning', href: `/map/${id}#study` } : { label: 'Start practising', href: `/map/${id}#practice` };
}

/** One quiet line instead of badges: what kind of step it is, what it is about, how long it takes. */
export function metaLine(activity: Pick<Activity, 'type' | 'estimatedMinutes' | 'activityConcepts'>): string {
  const topic = activity.activityConcepts[0]?.concept.title;
  return [typeLabel(activity.type), topic, activity.estimatedMinutes ? `${activity.estimatedMinutes} min` : null].filter(Boolean).join(' · ');
}

export type HomeStage = 'new' | 'started';

/** A newcomer sees one step and a short guide; the progress grid and coach appear once there is something to show. */
export function homeStage(stats: TodayResponse['stats'] | undefined): HomeStage {
  return (stats?.sessions ?? 0) > 0 ? 'started' : 'new';
}

export interface GuideStep {
  title: string;
  hint: string;
  done: boolean;
  href?: string;
}

/** The three things that get someone going, with what they have already done ticked off. */
export function gettingStarted(stats: TodayResponse['stats'] | undefined): GuideStep[] {
  const topics = stats?.topics ?? 0;
  const sessions = stats?.sessions ?? 0;
  return [
    { title: 'Choose what to learn', hint: 'Start from a ready-made topic, or let the AI draft one for you.', done: topics > 0, href: '/map/templates' },
    { title: 'Study your first topic', hint: 'Open a topic and press Create a lesson. It is written for you.', done: sessions > 0, href: topics > 0 ? '/map' : undefined },
    { title: 'Log it', hint: 'Press Done on a step. Your progress and streak start from here.', done: sessions > 0 },
  ];
}

/** "For you · 30 min": the choice the person has made, shown quietly instead of a row of controls. */
export function describeChoice(intentLabel: string, minutes: number): string {
  return `${intentLabel} · ${minutes} min`;
}

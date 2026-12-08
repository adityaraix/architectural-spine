import type { LearnerProfile } from '@/types/api';

export interface Choice<T extends string> {
  value: T;
  label: string;
}

export const LEVELS: Array<Choice<NonNullable<LearnerProfile['level']>>> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'some', label: 'Some experience' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'unsure', label: 'Not sure' },
];

export const MOTIVES: Array<Choice<NonNullable<LearnerProfile['motivation']>>> = [
  { value: 'hobby', label: 'Hobby' },
  { value: 'career', label: 'Career' },
  { value: 'project', label: 'A project' },
  { value: 'skill', label: 'A specific skill' },
  { value: 'curiosity', label: 'Curiosity' },
  { value: 'other', label: 'Other' },
];

export const STYLES: Array<Choice<NonNullable<LearnerProfile['style']>>> = [
  { value: 'practical', label: 'Mostly practical' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'theory', label: 'Theory-heavy' },
  { value: 'project', label: 'Project-based' },
  { value: 'unsure', label: 'Not sure' },
];

export const TIMES: Array<Choice<NonNullable<LearnerProfile['time']>>> = [
  { value: '10-20', label: '10–20 min' },
  { value: '20-45', label: '20–45 min' },
  { value: '45-90', label: '45–90 min' },
  { value: 'variable', label: 'It varies' },
];

/** Minutes to start Today on, for a person's usual time. Matches the server. */
export function minutesForTime(time: LearnerProfile['time']): number {
  if (time === '10-20') return 15;
  if (time === '45-90') return 60;
  return 30;
}

/** Only what was actually filled in, so an untouched form sends nothing. */
export function cleanProfile(p: LearnerProfile): LearnerProfile {
  const out: LearnerProfile = {};
  for (const [k, v] of Object.entries(p)) {
    const value = typeof v === 'string' ? v.trim() : v;
    if (value) (out as Record<string, unknown>)[k] = value;
  }
  return out;
}

export const isProfileEmpty = (p: LearnerProfile): boolean => Object.keys(cleanProfile(p)).length === 0;

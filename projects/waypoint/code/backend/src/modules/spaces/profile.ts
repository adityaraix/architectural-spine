import { z } from 'zod';

/**
 * A few high-value facts about the learner, kept with the space (in
 * `settings.profile`, so no table of its own). Every field is optional: the
 * point is to start quickly, and anything left out is simply not used.
 */
export const LEVELS = ['beginner', 'some', 'intermediate', 'advanced', 'unsure'] as const;
export const MOTIVES = ['hobby', 'career', 'project', 'skill', 'curiosity', 'other'] as const;
export const STYLES = ['practical', 'balanced', 'theory', 'project', 'unsure'] as const;
export const TIMES = ['10-20', '20-45', '45-90', 'variable'] as const;

export const learnerProfileSchema = z.object({
  goal: z.string().trim().max(500).optional(),
  level: z.enum(LEVELS).optional(),
  motivation: z.enum(MOTIVES).optional(),
  style: z.enum(STYLES).optional(),
  time: z.enum(TIMES).optional(),
  known: z.string().trim().max(1000).optional(),
});

export type LearnerProfile = z.infer<typeof learnerProfileSchema>;

/** Reads the profile out of a space's stored settings, ignoring anything that does not validate. */
export function readProfile(settings: unknown): LearnerProfile | undefined {
  if (!settings || typeof settings !== 'object') return undefined;
  const parsed = learnerProfileSchema.safeParse((settings as { profile?: unknown }).profile);
  if (!parsed.success) return undefined;
  const p = parsed.data;
  return Object.values(p).some((v) => v !== undefined && v !== '') ? p : undefined;
}

/** A profile with its empty strings removed, so "nothing typed" is stored as nothing. */
export function cleanProfile(profile: LearnerProfile): LearnerProfile {
  const out: LearnerProfile = {};
  for (const [key, value] of Object.entries(profile)) if (value !== undefined && value !== '') (out as Record<string, unknown>)[key] = value;
  return out;
}


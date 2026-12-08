import type { LearnerProfile } from '../modules/spaces/profile';
import type { DomainPack, PackModule } from './types';

const STOP = new Set(['want', 'learn', 'learning', 'play', 'make', 'know', 'know', 'about', 'with', 'that', 'this', 'would', 'like', 'into', 'from', 'have', 'some', 'more', 'than', 'then', 'them', 'they', 'their', 'what', 'when', 'will', 'your', 'able', 'good', 'well', 'really', 'getting', 'start', 'eventually', 'become', 'using', 'build']);

/** Lower-case word stems from free text: enough to match "songs" with "song" and "chords" with "chord". */
export function tokens(text: string | undefined): Set<string> {
  const out = new Set<string>();
  for (const raw of (text ?? '').toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 4 || STOP.has(raw)) continue;
    out.add(raw.length > 4 && raw.endsWith('s') ? raw.slice(0, -1) : raw);
  }
  return out;
}

const PRACTICAL_KINDS = new Set(['skill', 'technique', 'tool']);

function moduleText(m: PackModule): string {
  return `${m.name} ${m.description} ${m.items.map((i) => `${i[0]} ${i[2]}`).join(' ')}`;
}

/** Does any word in `have` equal `word` or start with it ("song" matches "songwriting")? */
function covers(have: Set<string>, word: string): boolean {
  for (const h of have) if (h === word || h.startsWith(word)) return true;
  return false;
}

function matches(wanted: Set<string>, m: PackModule): string[] {
  const have = tokens(moduleText(m));
  return [...wanted].filter((t) => covers(have, t));
}

/** Words that match the module's own name count for more: the person named the thing the module is about. */
function nameMatches(wanted: Set<string>, m: PackModule): string[] {
  const have = tokens(`${m.name} ${m.key}`);
  return [...wanted].filter((t) => covers(have, t));
}

export interface ModuleAdvice {
  /** Every module, best fit first. Ties keep the pack's own order, which is a sensible teaching order. */
  order: string[];
  /** The few to start with. */
  recommended: string[];
  /** Why each recommended module is there, in plain words. */
  reasons: Record<string, string>;
}

/** How many modules to start with: fewer for a beginner, so the first map is small enough to use. */
export function startCount(level: LearnerProfile['level'], total: number): number {
  const n = level === 'advanced' ? total : level === 'intermediate' ? 4 : level === 'some' ? 3 : 2;
  return Math.max(1, Math.min(total, n));
}

/**
 * Chooses and orders a pack's modules for one learner. Pure and deterministic: it uses only the
 * profile and the pack, so it works with no AI. A module is favoured when its words match what the
 * learner said they want or already know (what they know is *not* favoured: it is skipped last),
 * and, for a practical or project-minded learner, when its items are mostly things to do.
 */
export function adviseModules(pack: DomainPack, profile: LearnerProfile | undefined): ModuleAdvice {
  const wanted = tokens(profile?.goal);
  const known = tokens(profile?.known);
  const practical = profile?.style === 'practical' || profile?.style === 'project';
  const theory = profile?.style === 'theory';

  const scored = pack.modules.map((m, index) => {
    const hit = matches(wanted, m);
    const named = nameMatches(wanted, m);
    const already = matches(known, m).filter((t) => !wanted.has(t));
    const doing = m.items.filter((i) => PRACTICAL_KINDS.has(i[1])).length / Math.max(1, m.items.length);
    let score = hit.length * 2 + named.length * 3 - already.length * 0.5;
    if (practical) score += doing;
    if (theory) score += 1 - doing;
    return { m, index, hit, score };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  const order = scored.map((s) => s.m.key);
  const recommended = order.slice(0, startCount(profile?.level, order.length));

  const reasons: Record<string, string> = {};
  for (const s of scored) {
    if (!recommended.includes(s.m.key)) continue;
    reasons[s.m.key] = s.hit.length
      ? `Matches what you said you want: ${s.hit.slice(0, 3).join(', ')}.`
      : practical && s.score > 0
        ? 'Mostly things to do, which suits how you like to learn.'
        : 'A common first step.';
  }
  return { order, recommended, reasons };
}

const LEVEL_TEXT: Record<NonNullable<LearnerProfile['level']>, string> = {
  beginner: 'a complete beginner',
  some: 'someone with some experience',
  intermediate: 'at an intermediate level',
  advanced: 'advanced',
  unsure: 'not sure of their level',
};
const MOTIVE_TEXT: Record<NonNullable<LearnerProfile['motivation']>, string> = {
  hobby: 'as a hobby',
  career: 'for their career',
  project: 'for a project they have in mind',
  skill: 'to gain a specific skill',
  curiosity: 'out of curiosity',
  other: 'for their own reasons',
};
const STYLE_TEXT: Record<NonNullable<LearnerProfile['style']>, string> = {
  practical: 'prefers learning by doing',
  balanced: 'likes a balance of doing and understanding',
  theory: 'likes understanding the theory first',
  project: 'learns best by working on a project',
  unsure: 'is not sure how they like to learn',
};
const TIME_TEXT: Record<NonNullable<LearnerProfile['time']>, string> = {
  '10-20': 'usually has 10 to 20 minutes',
  '20-45': 'usually has 20 to 45 minutes',
  '45-90': 'usually has 45 to 90 minutes',
  variable: 'has a varying amount of time',
};

/** A short, plain description of the learner for an AI prompt, or an empty string if nothing is known. */
export function describeLearner(profile: LearnerProfile | undefined): string {
  if (!profile) return '';
  const parts: string[] = [];
  if (profile.level) parts.push(`They are ${LEVEL_TEXT[profile.level]}.`);
  if (profile.motivation) parts.push(`They are learning ${MOTIVE_TEXT[profile.motivation]}.`);
  if (profile.style) parts.push(`They ${STYLE_TEXT[profile.style]}.`);
  if (profile.time) parts.push(`They ${TIME_TEXT[profile.time]}.`);
  return parts.join(' ');
}

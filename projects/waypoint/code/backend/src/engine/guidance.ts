/**
 * Honest messaging for when the engine has too little to work with. At low
 * data volumes its suggestions are an echo of what the user just typed, so
 * rather than dress that up as intelligence we say so and point at the one
 * thing that would make it better. Pure: takes counts, returns a message.
 */
export interface GuidanceInput {
  /** Concepts that can be learned (areas excluded). */
  learnableConcepts: number;
  /** Practice sessions ever logged in this space. */
  totalSessions: number;
  activeProjects: number;
  suggestionsReturned: number;
  minutes: number;
}

export interface Guidance {
  kind: 'empty_map' | 'sparse_map' | 'no_history' | 'nothing_fits';
  message: string;
  action: { label: string; href: string };
}

export const SPARSE_MAP_THRESHOLD = 8;

export function lowDataGuidance(input: GuidanceInput): Guidance | null {
  if (input.learnableConcepts === 0 && input.activeProjects === 0) {
    return {
      kind: 'empty_map',
      message:
        'There is nothing to suggest yet. Start from a ready-made template, describe what you want to learn and let the AI draft a map, or add concepts by hand. You can edit anything before it is added.',
      action: { label: 'Choose a starting point', href: '/map/templates' },
    };
  }

  if (input.suggestionsReturned === 0) {
    return {
      kind: 'nothing_fits',
      message: `Nothing fits in ${input.minutes} minutes right now. Try a longer session, or add a concept or project to give me more to work with.`,
      action: { label: 'Add concepts', href: '/map' },
    };
  }

  if (input.learnableConcepts < SPARSE_MAP_THRESHOLD) {
    return {
      kind: 'sparse_map',
      message:
        'With only a few concepts, these suggestions mostly echo what you have added. Add more concepts and link them (what builds on what) and the suggestions will start connecting ideas.',
      action: { label: 'Grow your map', href: '/map' },
    };
  }

  if (input.totalSessions === 0) {
    return {
      kind: 'no_history',
      message: 'Suggestions get much better once I know what you actually do. Log your first session after trying one.',
      action: { label: 'Capture a note instead', href: '/inbox' },
    };
  }

  return null;
}

export type SectionId = 'spaces' | 'ai' | 'account' | 'data' | 'preferences';

export const SECTIONS: Array<{ id: SectionId; label: string; blurb: string }> = [
  { id: 'spaces', label: 'Spaces & learning', blurb: 'Your spaces, what you are learning, and what matters right now.' },
  { id: 'ai', label: 'AI', blurb: 'Connect an AI service, see what it used, and review its calls.' },
  { id: 'account', label: 'Account & security', blurb: 'Your password and recovery code.' },
  { id: 'data', label: 'Data & files', blurb: 'Uploaded files, exporting a copy, and deleting your account.' },
  { id: 'preferences', label: 'Preferences', blurb: 'How the app looks and behaves in this browser.' },
];

export const DEFAULT_SECTION: SectionId = 'spaces';

/** Reads "#ai" (or "ai") into a section id; anything unknown falls back to the default. */
export function sectionFromHash(hash: string | null | undefined): SectionId {
  const id = (hash ?? '').replace(/^#/, '').toLowerCase();
  return SECTIONS.find((s) => s.id === id)?.id ?? DEFAULT_SECTION;
}

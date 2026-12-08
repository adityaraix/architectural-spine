export type NoteKindFilter = 'all' | 'note' | 'reflection';

export interface NotesFilter {
  kind: NoteKindFilter;
  tag: string | null;
  query: string;
}

/** What to say when the notes list is empty: "nothing yet" only when nothing is filtered, otherwise name the filter. */
export function notesEmptyMessage(filter: NotesFilter): { title: string; hint: string; filtered: boolean } {
  const { kind, tag, query } = filter;
  if (!tag && !query.trim() && kind === 'all') {
    return {
      title: 'No notes yet',
      hint: 'Write down a thought, a lesson or a question. Put a topic name in double square brackets, like [[Major scale]], to link it to your map.',
      filtered: false,
    };
  }
  const parts: string[] = [];
  if (kind === 'reflection') parts.push('reflections');
  else if (kind === 'note') parts.push('plain notes');
  else parts.push('notes');
  if (tag) parts.push(`tagged #${tag}`);
  if (query.trim()) parts.push(`matching “${query.trim()}”`);
  return { title: `No ${parts.join(' ')}`, hint: 'Try fewer words or another filter, or clear them all.', filtered: true };
}

export const KIND_OPTIONS: Array<{ value: NoteKindFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'note', label: 'Notes' },
  { value: 'reflection', label: 'Reflections' },
];

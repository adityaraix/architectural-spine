/**
 * Puts `text` into `value` where the cursor (or selection) is, on its own lines, and says where the cursor
 * should go afterwards. Used by the insert buttons for blocks, so a diagram lands cleanly between paragraphs
 * instead of in the middle of a sentence.
 */
export function insertAtSelection(value: string, start: number, end: number, text: string): { value: string; cursor: number } {
  const s = Math.max(0, Math.min(start, value.length));
  const e = Math.max(s, Math.min(end, value.length));
  const before = value.slice(0, s);
  const after = value.slice(e);
  const lead = before.length === 0 || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = after.length === 0 ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const inserted = `${lead}${text}${tail}`;
  return { value: `${before}${inserted}${after}`, cursor: before.length + inserted.length };
}

import type { ZodIssue } from 'zod';
import type { ReplyProblem } from './json';

export interface ReplyIssue {
  /** Where the problem is, in words: "nodes → item 3 → title". */
  where: string;
  /** What is wrong, in words: "is missing". */
  problem: string;
}

const MAX_ISSUES = 8;

function where(path: Array<string | number>): string {
  if (path.length === 0) return 'the reply';
  return path.map((part) => (typeof part === 'number' ? `item ${part + 1}` : String(part))).join(' → ');
}

function problem(issue: ZodIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      if (issue.received === 'undefined') return 'is missing';
      if (issue.received === 'null') return 'is empty (null)';
      return `should be ${article(issue.expected)}, not ${issue.received === 'object' ? 'an object' : article(String(issue.received))}`;
    case 'too_small':
      if (issue.type === 'string') return issue.minimum === 1 ? 'is empty' : `is too short (at least ${issue.minimum} characters)`;
      if (issue.type === 'array') return issue.minimum === 1 ? 'has no items' : `needs at least ${issue.minimum} items`;
      return issue.message;
    case 'too_big':
      if (issue.type === 'string') return `is too long (at most ${issue.maximum} characters)`;
      if (issue.type === 'array') return `has too many items (at most ${issue.maximum})`;
      return issue.message;
    case 'invalid_enum_value':
      return `must be one of: ${issue.options.join(', ')}`;
    case 'invalid_literal':
      return `must be exactly ${JSON.stringify(issue.expected)}`;
    case 'unrecognized_keys':
      return `has fields that are not expected (${issue.keys.join(', ')})`;
    default:
      return issue.message;
  }
}

function article(word: string): string {
  const w = word === 'array' ? 'a list' : word === 'object' ? 'an object' : /^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`;
  return w;
}

/** Turns zod's findings into short, human sentences, at most a handful so the list stays readable. */
export function describeIssues(issues: ZodIssue[]): ReplyIssue[] {
  const seen = new Set<string>();
  const out: ReplyIssue[] = [];
  for (const issue of issues) {
    const item = { where: where(issue.path), problem: problem(issue) };
    const key = `${item.where}|${item.problem}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length === MAX_ISSUES) break;
  }
  return out;
}

export const issueLine = (i: ReplyIssue) => `${i.where} ${i.problem}`;

const TAIL = 'Reply again with ONLY the corrected JSON, with no explanation and no code fences, in exactly the format I gave you. Keep everything that was already correct.';

/**
 * Text to paste back into the same chatbot conversation so it can fix its own
 * reply. Built from what was actually wrong, so the chatbot knows what to change.
 */
export function buildFixPrompt(why: { problem: ReplyProblem } | { issues: ReplyIssue[] }): string {
  if ('problem' in why) {
    switch (why.problem) {
      case 'empty':
        return `You did not send a reply. ${TAIL}`;
      case 'no_json':
        return `Your last reply did not contain any JSON. ${TAIL}`;
      case 'cut_off':
        return `Your last reply was cut off before the JSON finished. Send the complete JSON again, and make it shorter if you need to (fewer items). ${TAIL}`;
      case 'invalid_json':
        return `Your last reply contained JSON, but it was not valid JSON (check commas, quotes and brackets). ${TAIL}`;
    }
  }
  return `Your last reply could not be used. Problems:\n${why.issues.map((i) => `- ${issueLine(i)}`).join('\n')}\n\n${TAIL}`;
}

/** One sentence for the person, shown above the list of problems. */
export function explainProblem(problem: ReplyProblem): string {
  switch (problem) {
    case 'empty':
      return 'Nothing was pasted.';
    case 'no_json':
      return 'That reply had no JSON in it. The chatbot may have answered in sentences instead.';
    case 'cut_off':
      return 'That reply looks cut off: the JSON stops before it ends. The chatbot may have run out of room.';
    case 'invalid_json':
      return 'That reply has JSON in it, but it is not valid (a missing comma, quote or bracket).';
  }
}

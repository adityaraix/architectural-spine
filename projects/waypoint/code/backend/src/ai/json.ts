const BRACKETS: Record<string, string> = { '{': '}', '[': ']' };

/** Index of the bracket that closes the one at `start`, ignoring brackets inside strings; -1 if it never closes. */
function matchEnd(text: string, start: number): number {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{' || c === '[') stack.push(BRACKETS[c]);
    else if (c === '}' || c === ']') {
      if (stack.pop() !== c) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

/** The outermost balanced {...} / [...] pieces of a text, in order. */
function balancedSpans(text: string): string[] {
  const spans: string[] = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    const end = matchEnd(text, i);
    if (end !== -1) {
      spans.push(text.slice(i, end + 1));
      i = end;
    }
  }
  return spans;
}

/**
 * Fixes the small slips chatbots make when writing JSON: curly quotes, comments,
 * trailing commas and stray invisible characters. Only used as a second try, so
 * valid JSON is never touched.
 */
export function repairJson(text: string): string {
  return text
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/,(\s*[}\]])/g, '$1');
}

function tryParse(candidate: string): { ok: true; value: unknown } | { ok: false } {
  for (const attempt of [candidate, repairJson(candidate)]) {
    try {
      return { ok: true, value: JSON.parse(attempt) };
    } catch {
      // try the repaired form, then give up on this candidate
    }
  }
  return { ok: false };
}

/**
 * Every JSON value that can be read out of a model reply, most likely first.
 * Models wrap JSON in prose or ``` fences even when told not to, and sometimes
 * show an example before the real answer, so callers should try each one
 * against what they expect. Order: the whole text, fenced blocks, then each
 * balanced {...} or [...] found in the prose.
 */
export function jsonCandidates(text: string): unknown[] {
  const pieces: string[] = [text.trim()];
  for (const fenced of text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)) pieces.push(fenced[1].trim());
  for (const piece of [...pieces]) for (const span of balancedSpans(piece)) pieces.push(span);
  pieces.push(...balancedSpans(text));

  const seen = new Set<string>();
  const out: unknown[] = [];
  for (const piece of pieces) {
    if (!piece || seen.has(piece)) continue;
    seen.add(piece);
    const parsed = tryParse(piece);
    // Bare numbers, strings and booleans are not an answer, only objects and arrays are.
    if (parsed.ok && typeof parsed.value === 'object' && parsed.value !== null) out.push(parsed.value);
  }
  return out;
}

/** The first JSON value in a reply. Throws if there is none. */
export function extractJson(text: string): unknown {
  const [first] = jsonCandidates(text);
  if (first === undefined) throw new SyntaxError('The reply did not contain valid JSON');
  return first;
}

export type ReplyProblem = 'empty' | 'no_json' | 'cut_off' | 'invalid_json';

/** Why a reply with no usable JSON is unusable, so the message can say the right thing. */
export function diagnoseNoJson(text: string): ReplyProblem {
  const t = text.trim();
  if (!t) return 'empty';
  const open = t.search(/[{[]/);
  if (open === -1) return 'no_json';
  // An opening bracket that never closes means the reply stopped part-way.
  if (matchEnd(t, open) === -1 && !/[}\]]\s*$/.test(t)) return 'cut_off';
  return 'invalid_json';
}

/**
 * Error text is shown to the user and stored in ai_runs, so it must never
 * carry a credential back (providers sometimes echo the key in a 401).
 */
export function scrub(message: string, secrets: Array<string | null | undefined>): string {
  let out = message;
  for (const secret of secrets) {
    if (secret && secret.length >= 4) out = out.split(secret).join('[redacted]');
  }
  return out.replace(/(sk-|AIza|Bearer\s+)[A-Za-z0-9_\-]{8,}/g, '[redacted]').slice(0, 300);
}

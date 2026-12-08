export interface LogRun {
  id: string;
  task: string;
  promptVersion: number;
  provider: string;
  model: string;
  status: 'ok' | 'failed';
  attempts: number;
  tokensIn: number | null;
  tokensOut: number | null;
  latencyMs: number;
  error: string | null;
  createdAt: string;
  hasContent: boolean;
}

export interface LogEntry extends Omit<LogRun, 'hasContent'> {
  content: { system: string; exchanges: Array<{ prompt: string; reply: string }> } | null;
}

/** A reply as readable lines: JSON is indented so two replies line up; anything else is left as written. */
export function prettyReply(reply: string): string {
  const trimmed = reply.trim();
  const candidates = [trimmed, trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()];
  for (const text of candidates) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object') return JSON.stringify(parsed, null, 2);
    } catch {
      // not JSON: show it as it came
    }
  }
  return trimmed;
}

export type Mark = 'same' | 'different';

/**
 * Which lines of two texts also appear, in order, in the other (a longest-common-subsequence match), so a
 * side-by-side view can highlight only what differs. Very long inputs are compared line by line without the match.
 */
export function lineDiff(a: string, b: string): { left: Array<{ text: string; mark: Mark }>; right: Array<{ text: string; mark: Mark }> } {
  const x = a.split('\n');
  const y = b.split('\n');
  const left = x.map((text) => ({ text, mark: 'different' as Mark }));
  const right = y.map((text) => ({ text, mark: 'different' as Mark }));

  if (x.length * y.length > 250_000) {
    x.forEach((line, i) => {
      if (y[i] === line) left[i].mark = right[i].mark = 'same';
    });
    return { left, right };
  }

  const table = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i -= 1) {
    for (let j = y.length - 1; j >= 0; j -= 1) {
      table[i][j] = x[i] === y[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      left[i].mark = right[j].mark = 'same';
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) i += 1;
    else j += 1;
  }
  return { left, right };
}

export interface CompareStats {
  words: [number, number];
  chars: [number, number];
  sameLines: number;
  totalLines: [number, number];
  identical: boolean;
}

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export function compareStats(a: string, b: string): CompareStats {
  const { left, right } = lineDiff(a, b);
  return {
    words: [words(a), words(b)],
    chars: [a.length, b.length],
    sameLines: left.filter((l) => l.mark === 'same').length,
    totalLines: [left.length, right.length],
    identical: a === b,
  };
}

/** Everything about one call as plain text, to paste into a note or another tool. */
export function entryAsText(entry: LogEntry): string {
  const exchanges = entry.content?.exchanges ?? [];
  const ex = { prompt: exchanges[0]?.prompt, reply: exchanges[exchanges.length - 1]?.reply };
  return [
    `Task: ${entry.task} (prompt v${entry.promptVersion})`,
    `Model: ${entry.provider} / ${entry.model}`,
    '',
    '--- SYSTEM ---',
    entry.content?.system ?? '',
    '',
    '--- PROMPT ---',
    ex?.prompt ?? '',
    '',
    '--- REPLY ---',
    ex?.reply ?? '',
  ].join('\n');
}

/** The system and user prompt as one message, ready to paste into any chatbot. */
export function promptAsOneMessage(entry: LogEntry): string {
  return `${entry.content?.system ?? ''}\n\n${entry.content?.exchanges[0]?.prompt ?? ''}`.trim();
}

/** The task's name for people: "explain_concept" becomes "Explain concept". */
export function taskLabel(task: string): string {
  const spaced = task.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

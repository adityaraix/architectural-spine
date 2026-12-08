export interface SseEvent {
  event: string;
  data: unknown;
}

/**
 * Splits a buffer of server-sent text into complete events and whatever is left over (a half-arrived event waits for the
 * next piece). Events are separated by a blank line; only `event:` and `data:` lines are read.
 */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const events: SseEvent[] = [];
  const normalised = buffer.replace(/\r\n/g, '\n');
  const blocks = normalised.split('\n\n');
  const rest = blocks.pop() ?? '';
  for (const block of blocks) {
    let event = 'message';
    const data: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
    }
    if (data.length === 0) continue;
    try {
      events.push({ event, data: JSON.parse(data.join('\n')) });
    } catch {
      // a malformed event is skipped rather than ending the stream
    }
  }
  return { events, rest };
}

/** Above this many characters, some free chatbots cut a pasted message short. */
export const LONG_PROMPT_CHARS = 12_000;

export const MAX_EXTRA_CHARS = 1000;

/** The prompt with the person's own extra instructions added at the end (if any). The format rules stay first, so they still apply. */
export function withExtra(prompt: string, extra: string): string {
  const note = extra.trim().slice(0, MAX_EXTRA_CHARS);
  return note ? `${prompt}\n\nExtra instructions from me (the JSON format above still applies): ${note}` : prompt;
}

export function isLongPrompt(text: string): boolean {
  return text.length > LONG_PROMPT_CHARS;
}

/** "12,345 characters" for the warning. */
export function sizeLabel(text: string): string {
  return `${text.length.toLocaleString('en-US')} characters`;
}

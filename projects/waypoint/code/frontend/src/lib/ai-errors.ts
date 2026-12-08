import type { ProviderErrorCode } from '@/types/api';

/** What to do about each failure, in plain words. The server only says what happened. */
const ADVICE: Record<ProviderErrorCode, string> = {
  no_key: 'This AI service needs an API key. Paste one in the key field.',
  key_unreadable: 'The saved key can no longer be read (the server’s ENCRYPTION_KEY changed). Enter the key again.',
  invalid_key: 'The key was rejected. Check you copied all of it, with no spaces, and that it belongs to this AI service.',
  forbidden: 'The key is valid but not allowed to do this. Check the key’s permissions, your plan, or whether the service is available in your region.',
  model_not_found: 'That model name is not available to this key. Use “Load models” to pick one from the list.',
  bad_request: 'The AI service refused the request. The model name or address may be wrong; try “Load models”.',
  rate_limited: 'Too many requests right now. Wait a minute and try again.',
  quota_exceeded: 'The free quota or credits are used up. Wait for it to reset, add credit, or use another AI service.',
  server_error: 'The AI service is having trouble. This is usually temporary; try again shortly.',
  unreachable: 'Could not connect. Check the address, your internet connection, or that a local server (like Ollama) is running.',
  timeout: 'The AI service took too long. Try again, or choose a smaller or faster model.',
  bad_response: 'The address answered, but not like an AI API. For OpenAI-style servers the address often ends in /v1.',
  empty_reply: 'The model returned nothing. Try another model.',
  unusable_answer: 'The model answered, but not in the format this app needs. Try a larger model.',
  unknown: 'Something unexpected went wrong. Try again.',
};

export const adviceFor = (code: ProviderErrorCode): string => ADVICE[code] ?? ADVICE.unknown;

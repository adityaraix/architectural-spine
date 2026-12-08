import { z } from 'zod';
import { userContent, type AiTask } from '../task';

/** The smallest possible task: proves a provider can answer in the required structure. Used by "Test connection". */
export const pingTask: AiTask<{ word: string }, { ok: boolean; echo: string }> = {
  name: 'ping',
  version: 1,
  system: 'Reply with ok set to true and echo set to the exact word given in the user content.',
  buildPrompt: (input) => `Word to echo:\n${userContent(input.word)}`,
  schema: z.object({ ok: z.boolean(), echo: z.string().max(100) }),
  maxOutputTokens: 100,
  mock: (input) => ({ ok: true, echo: input.word }),
};

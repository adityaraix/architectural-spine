import { ProviderError, type GenerateRequest, type GenerateResult, type LLMProvider, type ProviderConfig } from '../types';
import { postJson, trimSlash } from './http';

export const ANTHROPIC_DEFAULT_BASE_URL = 'https://api.anthropic.com';

interface Messages {
  model?: string;
  content?: Array<{ type: string; text?: string }>;
  usage?: { input_tokens?: number; output_tokens?: number };
}

export function anthropic(config: ProviderConfig): LLMProvider {
  return {
    kind: 'anthropic',
    async generate(request: GenerateRequest): Promise<GenerateResult> {
      if (!config.apiKey) throw new ProviderError('No API key is saved for this provider', false, undefined, 'no_key');
      const base = trimSlash(config.baseUrl ?? ANTHROPIC_DEFAULT_BASE_URL);
      const reply = (await postJson(
        `${base}/v1/messages`,
        { 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01' },
        {
          model: config.model,
          max_tokens: request.maxOutputTokens,
          temperature: 0.2,
          system: request.system,
          messages: [{ role: 'user', content: request.prompt }],
        },
        request.signal,
      )) as Messages;

      const text = reply.content
        ?.filter((block) => block.type === 'text')
        .map((block) => block.text ?? '')
        .join('');
      if (!text) throw new ProviderError('The provider returned an empty reply', false, undefined, 'empty_reply');
      return {
        text,
        model: reply.model ?? config.model,
        usage: { tokensIn: reply.usage?.input_tokens, tokensOut: reply.usage?.output_tokens },
      };
    },
  };
}

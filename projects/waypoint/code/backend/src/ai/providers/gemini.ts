import { ProviderError, type GenerateRequest, type GenerateResult, type LLMProvider, type ProviderConfig } from '../types';
import { postJson, trimSlash } from './http';

export const GEMINI_DEFAULT_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

interface GenerateContent {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
}

export function gemini(config: ProviderConfig): LLMProvider {
  return {
    kind: 'gemini',
    async generate(request: GenerateRequest): Promise<GenerateResult> {
      if (!config.apiKey) throw new ProviderError('No API key is saved for this provider', false, undefined, 'no_key');
      const base = trimSlash(config.baseUrl ?? GEMINI_DEFAULT_BASE_URL);
      // The key goes in a header, not the URL, so it can't end up in a log line.
      const reply = (await postJson(
        `${base}/models/${encodeURIComponent(config.model)}:generateContent`,
        { 'x-goog-api-key': config.apiKey },
        {
          systemInstruction: { parts: [{ text: request.system }] },
          contents: [{ role: 'user', parts: [{ text: request.prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            maxOutputTokens: request.maxOutputTokens,
            temperature: 0.2,
          },
        },
        request.signal,
      )) as GenerateContent;

      const text = reply.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
      if (!text) throw new ProviderError('The provider returned an empty reply', false, undefined, 'empty_reply');
      return {
        text,
        model: config.model,
        usage: { tokensIn: reply.usageMetadata?.promptTokenCount, tokensOut: reply.usageMetadata?.candidatesTokenCount },
      };
    },
  };
}

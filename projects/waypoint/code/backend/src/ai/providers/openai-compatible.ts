import { ProviderError, type GenerateRequest, type GenerateResult, type LLMProvider, type ProviderConfig } from '../types';
import { postEventStream, postJson, trimSlash } from './http';

export const OPENAI_DEFAULT_BASE_URL = 'https://api.openai.com/v1';
/** Extra output tokens allowed through OpenRouter, for models that spend some on reasoning first. */
export const OPENROUTER_REASONING_ROOM = 3000;

interface StreamChunk {
  model?: string;
  choices?: Array<{ delta?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: unknown };
}

interface ChatCompletion {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

/** Anything that speaks /chat/completions: OpenAI, OpenRouter, Groq, Ollama (http://localhost:11434/v1), ... */
export function openAiCompatible(config: ProviderConfig): LLMProvider {
  function setup(request: GenerateRequest) {
    const base = trimSlash(config.baseUrl ?? OPENAI_DEFAULT_BASE_URL);
    // OpenRouter fronts many "thinking" models whose reasoning tokens count against the output limit, so a reply
    // can be cut off mid-JSON. Ask for light reasoning and leave room for it. Other servers get the plain request.
    const viaOpenRouter = /(^|\.)openrouter\.ai$/i.test(new URL(base).hostname);
    return {
      url: `${base}/chat/completions`,
      headers: (config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}) as Record<string, string>,
      body: {
        model: config.model,
        messages: [
          { role: 'system', content: request.system },
          { role: 'user', content: request.prompt },
        ],
        max_tokens: request.maxOutputTokens + (viaOpenRouter ? OPENROUTER_REASONING_ROOM : 0),
        temperature: 0.2,
        response_format: { type: 'json_object' },
        ...(viaOpenRouter ? { reasoning: { effort: 'low' } } : {}),
      },
    };
  }

  return {
    kind: 'openai_compatible',
    async generate(request: GenerateRequest): Promise<GenerateResult> {
      const { url, headers, body } = setup(request);
      const reply = (await postJson(url, headers, body, request.signal)) as ChatCompletion;

      const text = reply.choices?.[0]?.message?.content;
      if (!text) throw new ProviderError('The provider returned an empty reply', false, undefined, 'empty_reply');
      return {
        text,
        model: reply.model ?? config.model,
        usage: { tokensIn: reply.usage?.prompt_tokens, tokensOut: reply.usage?.completion_tokens },
      };
    },

    async generateStream(request: GenerateRequest, onText: (chunk: string) => void): Promise<GenerateResult> {
      const { url, headers, body } = setup(request);
      let text = '';
      let model = config.model;
      let usage: GenerateResult['usage'];
      await postEventStream(
        url,
        headers,
        { ...body, stream: true, stream_options: { include_usage: true } },
        (event) => {
          const e = event as StreamChunk;
          if (e.error) throw new ProviderError(`The provider reported a problem: ${String(e.error.message ?? 'unknown').slice(0, 200)}`, true, undefined, 'server_error');
          if (e.model) model = e.model;
          if (e.usage) usage = { tokensIn: e.usage.prompt_tokens, tokensOut: e.usage.completion_tokens };
          const piece = e.choices?.[0]?.delta?.content;
          if (piece) {
            text += piece;
            onText(piece);
          }
        },
        request.signal,
      );
      if (!text) throw new ProviderError('The provider returned an empty reply', false, undefined, 'empty_reply');
      return { text, model, usage };
    },
  };
}

import { ANTHROPIC_DEFAULT_BASE_URL } from './providers/anthropic';
import { GEMINI_DEFAULT_BASE_URL } from './providers/gemini';
import { getJson, trimSlash } from './providers/http';
import { OPENAI_DEFAULT_BASE_URL } from './providers/openai-compatible';
import { ProviderError, type ProviderConfig } from './types';

const MAX_MODELS = 300;

/**
 * Asks a provider which models this key can use, so the person picks from a
 * list instead of guessing a name. Only model names are returned.
 */
export async function listModels(config: Omit<ProviderConfig, 'model'>, signal?: AbortSignal): Promise<string[]> {
  let names: string[];
  switch (config.kind) {
    case 'mock':
      return ['mock', 'mock-rate-limited', 'mock-down', 'mock-unauthorized', 'mock-invalid-once', 'mock-always-invalid'];

    case 'openai_compatible': {
      const base = trimSlash(config.baseUrl ?? OPENAI_DEFAULT_BASE_URL);
      const reply = (await getJson(`${base}/models`, config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}, signal)) as {
        data?: Array<{ id?: unknown }>;
        models?: Array<{ name?: unknown; id?: unknown }>;
      };
      // OpenAI-style servers answer {data:[{id}]}; a few answer {models:[{name}]}.
      const rows = reply.data ?? reply.models ?? [];
      names = rows.map((r) => ('id' in r ? r.id : (r as { name?: unknown }).name)).filter((n): n is string => typeof n === 'string');
      break;
    }

    case 'anthropic': {
      if (!config.apiKey) throw new ProviderError('No API key was given', false, undefined, 'no_key');
      const base = trimSlash(config.baseUrl ?? ANTHROPIC_DEFAULT_BASE_URL);
      const reply = (await getJson(`${base}/v1/models?limit=100`, { 'x-api-key': config.apiKey, 'anthropic-version': '2023-06-01' }, signal)) as {
        data?: Array<{ id?: unknown }>;
      };
      names = (reply.data ?? []).map((r) => r.id).filter((n): n is string => typeof n === 'string');
      break;
    }

    case 'gemini': {
      if (!config.apiKey) throw new ProviderError('No API key was given', false, undefined, 'no_key');
      const base = trimSlash(config.baseUrl ?? GEMINI_DEFAULT_BASE_URL);
      const reply = (await getJson(`${base}/models?pageSize=200`, { 'x-goog-api-key': config.apiKey }, signal)) as {
        models?: Array<{ name?: unknown; supportedGenerationMethods?: unknown }>;
      };
      names = (reply.models ?? [])
        .filter((m) => !Array.isArray(m.supportedGenerationMethods) || m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => (typeof m.name === 'string' ? m.name.replace(/^models\//, '') : ''))
        .filter(Boolean);
      break;
    }
  }

  if (names.length === 0) throw new ProviderError('The provider listed no models for this key', false, undefined, 'bad_response');
  return [...new Set(names)].sort().slice(0, MAX_MODELS);
}

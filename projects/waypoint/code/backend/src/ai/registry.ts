import { anthropic } from './providers/anthropic';
import { gemini } from './providers/gemini';
import { mock } from './providers/mock';
import { openAiCompatible } from './providers/openai-compatible';
import type { LLMProvider, ProviderConfig } from './types';

/** The one place that knows which adapter speaks which protocol. */
export function createProvider(config: ProviderConfig): LLMProvider {
  switch (config.kind) {
    case 'mock':
      return mock(config);
    case 'openai_compatible':
      return openAiCompatible(config);
    case 'anthropic':
      return anthropic(config);
    case 'gemini':
      return gemini(config);
  }
}

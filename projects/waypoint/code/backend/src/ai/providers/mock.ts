import { ProviderError, type GenerateRequest, type GenerateResult, type LLMProvider, type ProviderConfig } from '../types';

/**
 * Deterministic and offline. It answers with the task's own canned
 * response, so every AI feature works (and can be tested) with no key, no
 * network and no cost. The model name selects a failure mode for testing
 * the runner:
 *
 *   mock-invalid-once   first call returns non-JSON, later calls are fine
 *   mock-always-invalid every call returns non-JSON
 *   mock-wrong-shape    returns valid JSON that fails the task's schema
 *   mock-rate-limited   always a retryable 429
 *   mock-down           always a retryable 503
 *   mock-unauthorized   always a non-retryable 401
 */
export function mock(config: ProviderConfig): LLMProvider {
  let calls = 0;
  return {
    kind: 'mock',
    async generate(request: GenerateRequest): Promise<GenerateResult> {
      calls += 1;
      const usage = { tokensIn: Math.ceil((request.system.length + request.prompt.length) / 4), tokensOut: 20 };

      switch (config.model) {
        case 'mock-rate-limited':
          throw new ProviderError('Provider returned 429: slow down', true, 429);
        case 'mock-down':
          throw new ProviderError('Provider returned 503: unavailable', true, 503);
        case 'mock-unauthorized':
          throw new ProviderError('Provider returned 401: bad key', false, 401);
        case 'mock-always-invalid':
          return { text: 'Sorry, I cannot do that as JSON.', model: config.model, usage };
        case 'mock-invalid-once':
          if (calls === 1) return { text: 'Here you go: {not json', model: config.model, usage };
          break;
        case 'mock-wrong-shape':
          return { text: JSON.stringify({ unexpected: true }), model: config.model, usage };
      }

      if (!request.mockResponse) {
        throw new ProviderError('This task has no mock response, so the mock provider cannot answer it', false);
      }
      return { text: JSON.stringify(request.mockResponse()), model: config.model, usage };
    },

    /** Delivers the same canned answer in small pieces, so streaming features can be built and tested offline. */
    async generateStream(request: GenerateRequest, onText: (chunk: string) => void): Promise<GenerateResult> {
      const result = await this.generate(request);
      for (let i = 0; i < result.text.length; i += 48) onText(result.text.slice(i, i + 48));
      return result;
    },
  };
}

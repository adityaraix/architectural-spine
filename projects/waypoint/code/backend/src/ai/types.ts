import type { LlmProviderKind } from '@prisma/client';

export interface Usage {
  tokensIn?: number;
  tokensOut?: number;
}

export interface GenerateRequest {
  system: string;
  prompt: string;
  maxOutputTokens: number;
  signal?: AbortSignal;
  /**
   * Only the mock provider reads this: a task's canned answer, so features
   * can be built and demoed offline. Real providers ignore it.
   */
  mockResponse?: () => unknown;
}

export interface GenerateResult {
  /** The model's raw text. The runner extracts and validates the JSON. */
  text: string;
  model: string;
  usage?: Usage;
}

/**
 * The seam that keeps the app independent of any one AI company. Feature
 * code talks to the runner; only adapters know a vendor's wire format.
 */
export interface LLMProvider {
  kind: LlmProviderKind;
  generate(request: GenerateRequest): Promise<GenerateResult>;
  /**
   * Optional: the same call, but each piece of text is passed to `onText` as it arrives, so a long answer can be shown while
   * it is still being written. Providers without it are simply called with `generate`.
   */
  generateStream?(request: GenerateRequest, onText: (chunk: string, restarted?: boolean) => void): Promise<GenerateResult>;
}

/**
 * Why a provider call failed, in terms a person can act on. The UI maps each
 * code to advice, so keep this list stable.
 */
export type ProviderErrorCode =
  | 'no_key' //          the provider needs a key and none is saved
  | 'key_unreadable' //  a saved key cannot be decrypted (ENCRYPTION_KEY changed)
  | 'invalid_key' //     401: the provider rejected the key
  | 'forbidden' //       403: key is valid but not allowed (region, plan, permission)
  | 'model_not_found' // the model name is wrong or not available to this key
  | 'bad_request' //     400/422: the provider refused the request itself
  | 'rate_limited' //    429: too many requests, try later
  | 'quota_exceeded' //  billing, credits or free-tier quota used up
  | 'server_error' //    5xx: the provider is having trouble
  | 'unreachable' //     could not connect (wrong URL, offline, server not running)
  | 'timeout' //         connected but no answer in time
  | 'bad_response' //    answered with something this app cannot read
  | 'empty_reply' //     answered with no text
  | 'unusable_answer' // answered, but not the JSON the task needs
  | 'unknown';

export function codeForStatus(status: number | undefined): ProviderErrorCode {
  if (status === undefined) return 'unknown';
  if (status === 401) return 'invalid_key';
  if (status === 402) return 'quota_exceeded';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'model_not_found';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'server_error';
  if (status >= 400) return 'bad_request';
  return 'unknown';
}

/**
 * A failure from a provider call. `retryable` marks transient problems
 * (rate limit, outage, timeout); the runner still moves on to the next
 * provider either way, but records which kind it was.
 */
export class ProviderError extends Error {
  public readonly code: ProviderErrorCode;

  constructor(
    message: string,
    public readonly retryable: boolean,
    public readonly status?: number,
    code?: ProviderErrorCode,
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code ?? codeForStatus(status);
  }
}

export interface ProviderConfig {
  kind: LlmProviderKind;
  baseUrl: string | null;
  model: string;
  apiKey: string | null;
}

import type { LlmProviderKind } from '@prisma/client';
import type { ZodIssue } from 'zod';
import { jsonCandidates, scrub } from './json';
import { buildSystemPrompt, type AiTask } from './task';
import { ProviderError, type LLMProvider, type ProviderErrorCode, type Usage } from './types';

export interface ConfiguredProvider {
  label: string;
  kind: LlmProviderKind;
  model: string;
  provider: LLMProvider;
  /** Secrets to scrub from any error text that leaves the runner. */
  secrets: Array<string | null>;
}

export interface AttemptRecord {
  provider: ConfiguredProvider;
  ok: boolean;
  attempts: number;
  usage: Usage;
  latencyMs: number;
  error?: string;
  retryable?: boolean;
  /** The exact text sent and received, in order. Stored only for people who opted in to keeping a copy. */
  trace?: { system: string; exchanges: Array<{ prompt: string; reply: string }> };
}

export interface TaskSuccess<O> {
  object: O;
  provider: string;
  model: string;
}

export interface ProviderFailure {
  provider: string;
  reason: string;
  retryable: boolean;
  code: ProviderErrorCode;
}

export class AiUnavailableError extends Error {
  constructor(public readonly failures: ProviderFailure[]) {
    super(failures.length === 0 ? 'No AI provider is set up' : 'Every AI provider failed');
    this.name = 'AiUnavailableError';
  }
}

function issuesToText(issues: ZodIssue[]): string {
  return issues
    .slice(0, 8)
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('; ')
    .slice(0, 600);
}

const add = (a: Usage, b?: Usage): Usage => ({
  tokensIn: (a.tokensIn ?? 0) + (b?.tokensIn ?? 0),
  tokensOut: (a.tokensOut ?? 0) + (b?.tokensOut ?? 0),
});

/**
 * Runs a task against an ordered list of providers. For each one: call,
 * parse, validate against the task's schema; if the answer is unusable,
 * ask once more with the validation errors; if that fails too, move to the
 * next provider. Nothing unvalidated ever leaves this function.
 */
export async function executeTask<I, O>(options: {
  task: AiTask<I, O>;
  input: I;
  providers: ConfiguredProvider[];
  record: (attempt: AttemptRecord) => Promise<void>;
  signal?: AbortSignal;
  /** If given, the first request to a provider that can stream passes its text on as it arrives. */
  onText?: (chunk: string, restarted?: boolean) => void;
}): Promise<TaskSuccess<O>> {
  const { task, input, providers, record, signal, onText } = options;
  const system = buildSystemPrompt(task);
  const prompt = task.buildPrompt(input);
  const mockResponse = task.mock ? () => task.mock!(input) : undefined;
  const failures: ProviderFailure[] = [];

  for (const configured of providers) {
    const started = Date.now();
    let usage: Usage = {};
    let attempts = 0;
    const exchanges: Array<{ prompt: string; reply: string }> = [];

    const call = async (userPrompt: string) => {
      const firstRequest = attempts === 0;
      attempts += 1;
      const request = { system, prompt: userPrompt, maxOutputTokens: task.maxOutputTokens, signal, mockResponse };
      // Only the first request is streamed: a repair request is a second attempt the person is not watching.
      const generate = () => (firstRequest && onText && configured.provider.generateStream ? configured.provider.generateStream(request, onText) : configured.provider.generate(request));
      let result: Awaited<ReturnType<typeof generate>>;
      try {
        try {
          result = await generate();
        } catch (error) {
          // A slow or briefly failing server (common on free tiers) gets one more try before this provider is given up on.
          if (!(error instanceof ProviderError && (error.code === 'timeout' || error.code === 'server_error')) || signal?.aborted) throw error;
          // Tell a listener the text so far is being thrown away, so it does not show the same words twice.
          if (firstRequest) onText?.('', true);
          result = await generate();
        }
      } catch (error) {
        // An empty reply (common from free models) is treated like any other unusable answer, so it gets the one retry.
        if (!(error instanceof ProviderError && error.code === 'empty_reply')) throw error;
        result = { text: '', model: configured.model, usage: {} };
      }
      usage = add(usage, result.usage);
      exchanges.push({ prompt: userPrompt, reply: result.text });
      return result;
    };

    const validate = (text: string): { ok: true; value: O } | { ok: false; why: string } => {
      const candidates = jsonCandidates(text);
      if (candidates.length === 0) return { ok: false, why: 'The reply was not valid JSON.' };
      let firstWhy = '';
      for (const json of candidates) {
        const parsed = task.schema.safeParse(json);
        if (parsed.success) return { ok: true, value: parsed.data };
        firstWhy ||= `The JSON did not match the schema: ${issuesToText(parsed.error.issues)}`;
      }
      return { ok: false, why: firstWhy };
    };

    try {
      let result = await call(prompt);
      let checked = validate(result.text);

      if (!checked.ok) {
        result = await call(`${prompt}\n\nYour previous reply was rejected. ${checked.why}\nReply again with only the corrected JSON.`);
        checked = validate(result.text);
      }

      if (checked.ok) {
        await record({ provider: configured, ok: true, attempts, usage, latencyMs: Date.now() - started, trace: { system, exchanges } });
        return { object: checked.value, provider: configured.label, model: result.model };
      }

      const reason = `The model's answer was unusable after a retry. ${checked.why}`;
      await record({ provider: configured, ok: false, attempts, usage, latencyMs: Date.now() - started, error: reason, retryable: false, trace: { system, exchanges } });
      failures.push({ provider: configured.label, reason, retryable: false, code: 'unusable_answer' });
    } catch (error) {
      const retryable = error instanceof ProviderError ? error.retryable : false;
      const reason = scrub(error instanceof Error ? error.message : 'Unknown error', configured.secrets);
      await record({ provider: configured, ok: false, attempts: Math.max(attempts, 1), usage, latencyMs: Date.now() - started, error: reason, retryable, trace: { system, exchanges } });
      failures.push({ provider: configured.label, reason, retryable, code: error instanceof ProviderError ? error.code : 'unknown' });
    }

    if (signal?.aborted) break;
  }

  throw new AiUnavailableError(failures);
}

import type { LlmProvider } from '@prisma/client';
import { createProvider } from '../../ai/registry';
import path from 'node:path';
import { decryptSecret, encryptSecret, EncryptionUnavailableError, keyHint, parseEncryptionKey } from '../../ai/crypto';
import { loadOrCreateKeyFile } from '../../ai/key-file';
import { AiUnavailableError, executeTask, type AttemptRecord, type ConfiguredProvider } from '../../ai/execute';
import { buildFixPrompt, describeIssues, explainProblem, issueLine, type ReplyIssue } from '../../ai/issues';
import { diagnoseNoJson, jsonCandidates, scrub, type ReplyProblem } from '../../ai/json';
import { buildSystemPrompt, type AiTask } from '../../ai/task';
import { listModels } from '../../ai/models';
import { ProviderError, type ProviderConfig } from '../../ai/types';
import { pingTask } from '../../ai/tasks/ping';
import { db } from '../../db/client';
import { env } from '../../env';
import { AppError, NotFoundError, RateLimitedError, ValidationError } from '../../lib/errors';
import { RateLimiter } from '../../lib/rate-limit';
import { saveContent } from './log';

// Parsed once at startup: a malformed key fails the boot loudly rather than
// silently disabling key storage.
const envKey = parseEncryptionKey(env.ENCRYPTION_KEY || undefined);
const encryptionKey = envKey ?? loadOrCreateKeyFile(path.join(env.DATA_DIR, 'encryption.key'));

export const keyStorageReady = () => encryptionKey !== null;
/** Where the encryption key comes from, so the app can tell people what to back up. */
export const keyStorageSource = (): 'env' | 'file' | 'none' => (envKey ? 'env' : encryptionKey ? 'file' : 'none');

class KeyStorageUnavailableError extends AppError {
  constructor() {
    super(new EncryptionUnavailableError().message, 503, 'key_storage_unavailable');
  }
}

export class NoProviderError extends AppError {
  constructor() {
    super('No AI provider is set up. Add one in Settings → AI.', 409, 'no_provider');
  }
}

export class AiRateLimitError extends AppError {
  constructor(limit: number) {
    super(`You have reached the limit of ${limit} AI calls per hour. Try again later.`, 429, 'ai_rate_limited');
  }
}

export class AiFailedError extends AppError {
  constructor(public readonly failures: AiUnavailableError['failures']) {
    super(`The AI request failed. ${failures.map((f) => `${f.provider}: ${f.reason}`).join(' | ')}`.slice(0, 500), 502, 'ai_failed');
  }
}

/** What the API may say about a provider. The encrypted key itself never leaves the server. */
export function publicProvider(p: LlmProvider) {
  return {
    id: p.id,
    kind: p.kind,
    label: p.label,
    baseUrl: p.baseUrl,
    model: p.model,
    hasKey: p.encryptedKey !== null,
    keyHint: p.keyHint,
    priority: p.priority,
    enabled: p.enabled,
  };
}

const KEY_REQUIRED = new Set(['anthropic', 'gemini']);

function encryptKeyFields(apiKey: string | undefined) {
  if (apiKey === undefined) return {};
  return { encryptedKey: encryptSecret(apiKey, encryptionKey), keyHint: keyHint(apiKey) };
}

export async function listProviders(userId: string) {
  const rows = await db.llmProvider.findMany({ where: { userId }, orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] });
  return rows.map(publicProvider);
}

export async function createProviderConfig(
  userId: string,
  input: { kind: LlmProvider['kind']; label: string; baseUrl?: string; model: string; apiKey?: string; enabled: boolean },
) {
  if (KEY_REQUIRED.has(input.kind) && !input.apiKey) throw new ValidationError('This provider needs an API key');
  if (input.kind === 'mock' && input.apiKey) throw new ValidationError('The mock provider takes no API key');

  const last = await db.llmProvider.findFirst({ where: { userId }, orderBy: { priority: 'desc' }, select: { priority: true } });
  const created = await db.llmProvider.create({
    data: {
      userId,
      kind: input.kind,
      label: input.label,
      baseUrl: input.baseUrl,
      model: input.model,
      enabled: input.enabled,
      priority: (last?.priority ?? -1) + 1,
      ...encryptKeyFields(input.apiKey),
    },
  });
  return publicProvider(created);
}

async function getOwned(userId: string, id: string) {
  const provider = await db.llmProvider.findFirst({ where: { id, userId } });
  if (!provider) throw new NotFoundError('Provider');
  return provider;
}

export async function updateProviderConfig(
  userId: string,
  id: string,
  input: { label?: string; baseUrl?: string | null; model?: string; apiKey?: string; clearKey?: boolean; enabled?: boolean },
) {
  const existing = await getOwned(userId, id);
  if (input.clearKey && KEY_REQUIRED.has(existing.kind)) throw new ValidationError('This provider needs an API key');

  const { apiKey, clearKey, ...rest } = input;
  const updated = await db.llmProvider.update({
    where: { id },
    data: { ...rest, ...(clearKey ? { encryptedKey: null, keyHint: null } : encryptKeyFields(apiKey)) },
  });
  return publicProvider(updated);
}

export async function deleteProviderConfig(userId: string, id: string) {
  await getOwned(userId, id);
  await db.llmProvider.delete({ where: { id } });
}

/** Sets priority from the order of `ids`. Ids that aren't the user's are rejected, not skipped. */
export async function reorderProviders(userId: string, ids: string[]) {
  const owned = await db.llmProvider.count({ where: { userId, id: { in: ids } } });
  if (owned !== new Set(ids).size) throw new NotFoundError('Provider');
  await db.$transaction(ids.map((id, index) => db.llmProvider.update({ where: { id }, data: { priority: index } })));
  return listProviders(userId);
}

function toConfigured(row: LlmProvider): ConfiguredProvider {
  let apiKey: string | null = null;
  let decryptError: string | null = null;
  if (row.encryptedKey) {
    try {
      apiKey = decryptSecret(row.encryptedKey, encryptionKey);
    } catch {
      decryptError = 'The saved key cannot be decrypted (the encryption key changed or was lost). Re-enter the key in Settings → AI services.';
    }
  }

  const provider = decryptError
    ? {
        kind: row.kind,
        async generate(): Promise<never> {
          throw new ProviderError(decryptError!, false, undefined, 'key_unreadable');
        },
      }
    : createProvider({ kind: row.kind, baseUrl: row.baseUrl, model: row.model, apiKey });

  return { label: row.label, kind: row.kind, model: row.model, provider, secrets: [apiKey] };
}

async function recordAttempt(userId: string, task: { name: string; version: number }, attempt: AttemptRecord) {
  // Usage only, unless the person turned on "keep a copy to compare" (see log.ts); then the exact text is kept apart.
  const run = await db.aiRun.create({
    data: {
      userId,
      task: task.name,
      promptVersion: task.version,
      provider: attempt.provider.kind,
      model: attempt.provider.model,
      status: attempt.ok ? 'ok' : 'failed',
      attempts: attempt.attempts,
      tokensIn: attempt.usage.tokensIn,
      tokensOut: attempt.usage.tokensOut,
      latencyMs: attempt.latencyMs,
      error: attempt.error,
    },
  });
  if (attempt.trace && task.name !== 'ping') await saveContent(userId, run.id, attempt.trace.system, attempt.trace.exchanges);
}

async function assertUnderRateLimit(userId: string) {
  const recent = await db.aiRun.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) }, provider: { not: 'cache' } } });
  if (recent >= env.AI_MAX_RUNS_PER_HOUR) throw new AiRateLimitError(env.AI_MAX_RUNS_PER_HOUR);
}

/**
 * The entry point every AI feature uses. Picks the user's enabled providers
 * in priority order, enforces the hourly limit, records usage, and returns
 * only a schema-validated object.
 */
export async function runTask<I, O>(userId: string, task: AiTask<I, O>, input: I, signal?: AbortSignal, onText?: (chunk: string, restarted?: boolean) => void) {
  const rows = await db.llmProvider.findMany({
    where: { userId, enabled: true },
    orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
  });
  if (rows.length === 0) throw new NoProviderError();
  await assertUnderRateLimit(userId);

  try {
    return await executeTask({
      task,
      input,
      providers: rows.map(toConfigured),
      record: (attempt) => recordAttempt(userId, task, attempt),
      signal,
      onText,
    });
  } catch (error) {
    if (error instanceof AiUnavailableError) throw new AiFailedError(error.failures);
    throw error;
  }
}

/**
 * Manual mode: the app does the thinking about what to ask and how to check
 * the answer, but the model is whatever chatbot the user pastes into. "prompt"
 * returns the exact text to paste; "reply" validates what they paste back
 * with the same rules as a real provider's answer (no automatic retry, since
 * the person is the one who would have to re-ask).
 */
export type Manual = { mode: 'prompt' } | { mode: 'reply'; reply: string };

export interface PromptBundle {
  system: string;
  prompt: string;
  /** system + prompt, ready to paste as a single message. */
  combined: string;
}

export type TaskOutcome<O> = { kind: 'done'; object: O; provider: string; model: string } | { kind: 'prompt'; bundle: PromptBundle };

/** What the person is shown when a pasted reply cannot be used: a sentence, the specific problems, and text to send back to the chatbot. */
export interface InvalidReplyDetails {
  problem: ReplyProblem | 'wrong_shape';
  issues: ReplyIssue[];
  fixPrompt: string;
}

class InvalidReplyError extends AppError {
  constructor(
    sentence: string,
    public readonly clientDetails: InvalidReplyDetails,
  ) {
    super(`That reply could not be used. ${sentence} Copy the correction request, paste it into the same chatbot, then paste its new reply here.`, 400, 'invalid_reply');
  }
}

export async function runTaskManual<I, O>(userId: string, task: AiTask<I, O>, input: I, manual: Manual | undefined, signal?: AbortSignal, onText?: (chunk: string, restarted?: boolean) => void): Promise<TaskOutcome<O>> {
  if (!manual) return { kind: 'done', ...(await runTask(userId, task, input, signal, onText)) };

  if (manual.mode === 'prompt') {
    const system = buildSystemPrompt(task);
    const prompt = task.buildPrompt(input);
    return { kind: 'prompt', bundle: { system, prompt, combined: `${system}\n\n${prompt}` } };
  }

  const started = Date.now();
  let object: O | undefined;
  let details: InvalidReplyDetails | undefined;
  let sentence = '';

  const candidates = jsonCandidates(manual.reply);
  if (candidates.length === 0) {
    const problem = diagnoseNoJson(manual.reply);
    sentence = explainProblem(problem);
    details = { problem, issues: [], fixPrompt: buildFixPrompt({ problem }) };
  } else {
    // A reply can hold an example before the real answer, so take the first piece that fits.
    let bestIssues: ReplyIssue[] | undefined;
    for (const candidate of candidates) {
      const parsed = task.schema.safeParse(candidate);
      if (parsed.success) {
        object = parsed.data;
        break;
      }
      const issues = describeIssues(parsed.error.issues);
      if (!bestIssues || issues.length < bestIssues.length) bestIssues = issues;
    }
    if (object === undefined && diagnoseNoJson(manual.reply) === 'cut_off') {
      // The outer JSON never closes, so the pieces that did parse are only fragments of a reply that stopped early.
      sentence = explainProblem('cut_off');
      details = { problem: 'cut_off', issues: [], fixPrompt: buildFixPrompt({ problem: 'cut_off' }) };
    } else if (object === undefined) {
      const issues = bestIssues ?? [];
      sentence = `It was JSON, but not in the format asked for: ${issues.slice(0, 3).map(issueLine).join('; ')}${issues.length > 3 ? '; and more' : ''}.`;
      details = { problem: 'wrong_shape', issues, fixPrompt: buildFixPrompt({ issues }) };
    }
  }

  const manualRun = await db.aiRun.create({
    data: {
      userId,
      task: task.name,
      promptVersion: task.version,
      provider: 'manual',
      model: 'pasted',
      status: object === undefined ? 'failed' : 'ok',
      latencyMs: Date.now() - started,
      error: object === undefined ? sentence : undefined,
    },
  });
  // The pasted reply is what another chatbot said, so it is the thing worth comparing.
  await saveContent(userId, manualRun.id, buildSystemPrompt(task), [{ prompt: task.buildPrompt(input), reply: manual.reply }]);
  if (object === undefined) throw new InvalidReplyError(sentence, details!);
  return { kind: 'done', object, provider: 'Pasted reply', model: 'manual' };
}

function decryptedKey(row: LlmProvider): string | null {
  if (!row.encryptedKey) return null;
  try {
    return decryptSecret(row.encryptedKey, encryptionKey);
  } catch {
    throw new ProviderError('The saved key cannot be decrypted (the encryption key changed or was lost). Enter the key again.', false, undefined, 'key_unreadable');
  }
}

export type CheckResult =
  | { ok: true; model: string; latencyMs: number }
  | { ok: false; reason: string; code: string; retryable: boolean; latencyMs: number };

async function pingOnce(userId: string, configured: ConfiguredProvider): Promise<CheckResult> {
  await assertUnderRateLimit(userId);
  const started = Date.now();
  try {
    const result = await executeTask({
      task: pingTask,
      input: { word: 'pong' },
      providers: [configured],
      record: (attempt) => recordAttempt(userId, pingTask, attempt),
    });
    return { ok: true, model: result.model, latencyMs: Date.now() - started };
  } catch (error) {
    if (error instanceof AiUnavailableError) {
      const f = error.failures[0];
      return { ok: false, reason: f?.reason ?? 'Failed', code: f?.code ?? 'unknown', retryable: f?.retryable ?? false, latencyMs: Date.now() - started };
    }
    throw error;
  }
}

/** Runs the ping task against exactly one saved provider (even a disabled one) and reports the outcome instead of throwing. */
export async function testProvider(userId: string, id: string) {
  return pingOnce(userId, toConfigured(await getOwned(userId, id)));
}

export interface DraftProvider {
  kind: LlmProvider['kind'];
  baseUrl?: string | null;
  model: string;
  apiKey?: string;
  /** Re-check an existing provider with edited settings, using its saved key unless a new one is given. */
  providerId?: string;
}

async function resolveDraft(userId: string, draft: { kind: LlmProvider['kind']; baseUrl?: string | null; apiKey?: string; providerId?: string }) {
  let apiKey = draft.apiKey ?? null;
  if (!apiKey && draft.providerId) {
    const saved = await getOwned(userId, draft.providerId);
    if (saved.kind !== draft.kind) throw new ValidationError('The saved key belongs to a different kind of provider');
    apiKey = decryptedKey(saved);
  }
  return { kind: draft.kind, baseUrl: draft.baseUrl ?? null, apiKey };
}

/** Tries settings that are not saved yet, so a wrong key or model is caught before it is stored. */
export async function checkDraftProvider(userId: string, draft: DraftProvider): Promise<CheckResult> {
  let resolved: Awaited<ReturnType<typeof resolveDraft>>;
  try {
    resolved = await resolveDraft(userId, draft);
  } catch (error) {
    if (error instanceof ProviderError) return { ok: false, reason: error.message, code: error.code, retryable: false, latencyMs: 0 };
    throw error;
  }
  const config: ProviderConfig = { ...resolved, model: draft.model };
  const configured: ConfiguredProvider = {
    label: 'Draft',
    kind: config.kind,
    model: config.model,
    provider: createProvider(config),
    secrets: [config.apiKey],
  };
  return pingOnce(userId, configured);
}

// Listing models calls out to a web address, so it is throttled like other costly actions.
const modelListLimiter = new RateLimiter(30, 10 * 60 * 1000);

export type ModelsResult =
  | { ok: true; models: string[] }
  | { ok: false; reason: string; code: string; retryable: boolean };

/** Lists the models a key can use. Failures are reported, not thrown, like a test. */
export async function modelsForDraft(userId: string, draft: Omit<DraftProvider, 'model'>): Promise<ModelsResult> {
  if (!env.DISABLE_RATE_LIMIT) {
    const limit = modelListLimiter.check(userId);
    if (!limit.allowed) throw new RateLimitedError(limit.retryAfterSeconds);
    modelListLimiter.hit(userId);
  }
  try {
    const resolved = await resolveDraft(userId, draft);
    return { ok: true, models: await listModels(resolved) };
  } catch (error) {
    if (error instanceof ProviderError) {
      return { ok: false, reason: scrub(error.message, [draft.apiKey]), code: error.code, retryable: error.retryable };
    }
    throw error;
  }
}

export async function usageSummary(userId: string) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [grouped, lastHour] = await Promise.all([
    db.aiRun.groupBy({
      by: ['provider', 'task', 'status'],
      where: { userId, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { tokensIn: true, tokensOut: true },
    }),
    db.aiRun.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } }),
  ]);

  return {
    windowDays: 30,
    runsLastHour: lastHour,
    hourlyLimit: env.AI_MAX_RUNS_PER_HOUR,
    totals: {
      runs: grouped.reduce((n, g) => n + g._count._all, 0),
      failed: grouped.filter((g) => g.status === 'failed').reduce((n, g) => n + g._count._all, 0),
      tokensIn: grouped.reduce((n, g) => n + (g._sum.tokensIn ?? 0), 0),
      tokensOut: grouped.reduce((n, g) => n + (g._sum.tokensOut ?? 0), 0),
    },
    byProvider: Object.values(
      grouped.reduce<Record<string, { provider: string; runs: number; failed: number; tokensIn: number; tokensOut: number }>>((acc, g) => {
        const row = (acc[g.provider] ??= { provider: g.provider, runs: 0, failed: 0, tokensIn: 0, tokensOut: 0 });
        row.runs += g._count._all;
        if (g.status === 'failed') row.failed += g._count._all;
        row.tokensIn += g._sum.tokensIn ?? 0;
        row.tokensOut += g._sum.tokensOut ?? 0;
        return acc;
      }, {}),
    ),
  };
}

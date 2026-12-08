import { EventEmitter } from 'node:events';
import { appendFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { basename, dirname } from 'node:path';
const MAX_HISTORY = 50;
const SWEEP_INTERVAL_MS = 2000;
const MAX_TEXT = 2000;
/** Sanitize the hook's tool_input.questions into our display shape. */
export function parseQuestions(toolInput) {
    const input = (toolInput ?? {});
    if (!Array.isArray(input.questions))
        return [];
    return input.questions.slice(0, 4).flatMap((q) => {
        const item = q;
        if (typeof item.question !== 'string')
            return [];
        const options = Array.isArray(item.options)
            ? item.options.slice(0, 12).flatMap((o) => {
                const opt = o;
                if (typeof opt.label !== 'string')
                    return [];
                return [{
                        label: opt.label.slice(0, MAX_TEXT),
                        description: typeof opt.description === 'string' ? opt.description.slice(0, MAX_TEXT) : null,
                    }];
            })
            : [];
        return [{
                question: item.question.slice(0, MAX_TEXT),
                header: typeof item.header === 'string' ? item.header.slice(0, 64) : null,
                options,
                multiSelect: item.multiSelect === true,
            }];
    });
}
/**
 * Pending AskUserQuestion requests. Same safety model as PermissionManager:
 * requests start pending; only an explicit answer resolves them; expiry means
 * "no opinion" and the terminal dialog appears — an answer is never invented.
 */
export class QuestionManager extends EventEmitter {
    auditPath;
    requests = new Map();
    order = [];
    waiters = new Map();
    sweepTimer;
    auditReady;
    constructor(auditPath) {
        super();
        this.auditPath = auditPath;
        this.auditReady = mkdir(dirname(auditPath), { recursive: true }).then(() => undefined);
        this.sweepTimer = setInterval(() => this.sweep(), SWEEP_INTERVAL_MS);
        this.sweepTimer.unref();
    }
    create(input) {
        const questions = parseQuestions(input.toolInput);
        if (questions.length === 0)
            return null;
        const now = Date.now();
        const request = {
            id: randomUUID(),
            origin: input.origin,
            toolUseId: input.toolUseId ?? null,
            sessionId: input.sessionId ?? null,
            cwd: input.cwd ?? null,
            project: input.cwd ? basename(input.cwd) : null,
            questions,
            rawToolInput: input.toolInput,
            status: 'pending',
            answers: null,
            createdAt: now,
            expiresAt: now + input.ttlMs,
            decidedAt: null,
            decidedBy: null,
            delivered: false,
        };
        this.requests.set(request.id, request);
        this.order.push(request.id);
        this.trim();
        this.audit('created', request);
        this.emit('change');
        return request;
    }
    /**
     * Answer from the dashboard. Every question must have a non-empty answer
     * (an option label, comma-joined labels for multiSelect, or custom text).
     */
    answer(id, answers, decidedBy) {
        const request = this.requests.get(id);
        if (!request || request.status !== 'pending' || Date.now() >= request.expiresAt)
            return null;
        for (const q of request.questions) {
            const value = answers[q.question];
            if (typeof value !== 'string' || value.trim().length === 0)
                return null;
        }
        request.answers = Object.fromEntries(request.questions.map((q) => [q.question, answers[q.question].slice(0, MAX_TEXT)]));
        request.status = 'answered_phone';
        request.decidedAt = Date.now();
        request.decidedBy = decidedBy;
        this.audit('answered', request);
        this.notify(id);
        this.emit('change');
        return request;
    }
    /**
     * PostToolUse arrived for (sessionId, toolUseId): the question was consumed.
     * If we answered it from the phone this is the delivery confirmation;
     * if it had expired to the terminal, this records the terminal answer.
     */
    noteToolCompleted(sessionId, toolUseId, toolResponse) {
        const request = [...this.requests.values()].find((r) => r.toolUseId !== null &&
            r.toolUseId === toolUseId &&
            (r.sessionId === sessionId || r.sessionId === null));
        if (!request)
            return null;
        if (request.status === 'answered_phone') {
            request.delivered = true;
        }
        else if (request.status === 'pending' || request.status === 'expired') {
            request.status = 'answered_terminal';
            request.decidedAt = Date.now();
            request.decidedBy = 'terminal';
            const resp = (toolResponse ?? {});
            if (resp.answers && typeof resp.answers === 'object') {
                request.answers = Object.fromEntries(Object.entries(resp.answers)
                    .filter(([, v]) => typeof v === 'string')
                    .map(([k, v]) => [k.slice(0, MAX_TEXT), v.slice(0, MAX_TEXT)]));
            }
            this.notify(request.id);
            this.audit('answered', request);
        }
        this.emit('change');
        return request;
    }
    async waitForOutcome(id, timeoutMs) {
        const request = this.requests.get(id);
        if (!request)
            return null;
        if (request.status === 'pending') {
            await new Promise((resolve) => {
                const list = this.waiters.get(id) ?? [];
                list.push(resolve);
                this.waiters.set(id, list);
                setTimeout(resolve, timeoutMs).unref();
            });
            const current = this.requests.get(id);
            if (current?.status === 'pending')
                this.expire(current);
        }
        return this.requests.get(id) ?? null;
    }
    list() {
        const all = this.order.map((id) => this.requests.get(id)).filter((r) => !!r);
        const pending = all.filter((r) => r.status === 'pending');
        const done = all.filter((r) => r.status !== 'pending').reverse();
        return [...pending, ...done];
    }
    dispose() {
        clearInterval(this.sweepTimer);
    }
    expire(request) {
        request.status = 'expired';
        request.decidedAt = Date.now();
        this.audit('expired', request);
        this.notify(request.id);
        this.emit('change');
    }
    sweep() {
        const now = Date.now();
        for (const request of this.requests.values()) {
            if (request.status === 'pending' && now >= request.expiresAt)
                this.expire(request);
        }
    }
    notify(id) {
        for (const resolve of this.waiters.get(id) ?? [])
            resolve();
        this.waiters.delete(id);
    }
    trim() {
        while (this.order.length > MAX_HISTORY) {
            const id = this.order[0];
            const request = id ? this.requests.get(id) : undefined;
            if (request && request.status === 'pending')
                break;
            this.order.shift();
            if (id)
                this.requests.delete(id);
        }
    }
    audit(event, r) {
        const entry = {
            ts: new Date().toISOString(),
            kind: 'question',
            event,
            id: r.id,
            origin: r.origin,
            sessionId: r.sessionId,
            toolUseId: r.toolUseId,
            project: r.project,
            questions: r.questions.map((q) => q.question.slice(0, 200)),
            status: r.status,
            ...(r.answers
                ? { answers: Object.fromEntries(Object.entries(r.answers).map(([k, v]) => [k.slice(0, 200), v.slice(0, 200)])) }
                : {}),
            ...(r.decidedBy ? { decidedBy: r.decidedBy } : {}),
        };
        this.auditReady
            .then(() => appendFile(this.auditPath, JSON.stringify(entry) + '\n'))
            .catch((err) => console.error('[audit] write failed:', err));
    }
}
//# sourceMappingURL=questions.js.map
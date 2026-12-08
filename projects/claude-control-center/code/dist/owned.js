import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { query } from '@anthropic-ai/claude-agent-sdk';
const MAX_OUTPUT = 200;
const MAX_TEXT = 8000;
/** How long a controller-owned permission/question waits for a phone decision. */
const DECISION_TTL_MS = 240_000;
function userMessage(text) {
    return { type: 'user', message: { role: 'user', content: text }, parent_tool_use_id: null };
}
/** Async queue that feeds streaming input to a running query(). */
class InputQueue {
    queue = [];
    resolvers = [];
    closed = false;
    push(msg) {
        const resolve = this.resolvers.shift();
        if (resolve)
            resolve(msg);
        else
            this.queue.push(msg);
    }
    close() {
        this.closed = true;
        for (const resolve of this.resolvers.splice(0))
            resolve(null);
    }
    async *[Symbol.asyncIterator]() {
        for (;;) {
            const queued = this.queue.shift();
            if (queued) {
                yield queued;
                continue;
            }
            if (this.closed)
                return;
            const next = await new Promise((r) => this.resolvers.push(r));
            if (next === null)
                return;
            yield next;
        }
    }
}
/**
 * Controller-owned Claude sessions (Tier 3B).
 *
 * CCC launches a session through the Agent SDK and owns its stdin, so the phone
 * can send it prompts. Permissions and questions are bridged to the SAME phone
 * card UI via the SDK's `canUseTool` callback — no PermissionRequest hook is
 * involved (owned sessions load `settingSources: []`, so `canUseTool` is the
 * only permission path and no duplicate cards appear). These sessions are
 * children of the CCC process: they die with it, so nothing is persisted.
 */
export class OwnedSessionManager extends EventEmitter {
    permissions;
    questions;
    audit;
    sessions = new Map();
    constructor(permissions, questions, audit) {
        super();
        this.permissions = permissions;
        this.questions = questions;
        this.audit = audit;
    }
    /** Launch a new controller-owned session in `cwd` with an initial prompt. */
    launch(cwd, prompt, by) {
        if (typeof cwd !== 'string' || !existsSync(cwd) || !statSync(cwd).isDirectory()) {
            return { ok: false, error: 'cwd must be an existing directory' };
        }
        if (typeof prompt !== 'string' || prompt.trim().length === 0) {
            return { ok: false, error: 'prompt required' };
        }
        const now = Date.now();
        const id = randomUUID();
        const input = new InputQueue();
        input.push(userMessage(prompt.slice(0, MAX_TEXT)));
        const q = query({
            prompt: input,
            options: {
                cwd,
                // No filesystem settings/hooks: canUseTool is the sole permission path.
                settingSources: [],
                permissionMode: 'default',
                canUseTool: (toolName, toolInput, { signal }) => this.bridge(id, toolName, toolInput, signal),
                stderr: () => {
                    /* swallow SDK stderr; surfaced via state/exitReason */
                },
            },
        });
        const session = {
            id,
            cwd,
            project: basename(cwd) || cwd,
            claudeSessionId: null,
            state: 'starting',
            createdAt: now,
            lastActivityAt: now,
            exitReason: null,
            output: [],
            inFlight: true,
            stopping: false,
            input,
            q,
        };
        this.sessions.set(id, session);
        this.audit('owned_launch', { ownedId: id, cwd, promptChars: prompt.length, by });
        void this.consume(session);
        this.emit('change');
        return { ok: true, view: this.view(session) };
    }
    /** Send a follow-up prompt to an idle owned session. */
    sendPrompt(id, text, by) {
        const s = this.sessions.get(id);
        if (!s)
            return { ok: false, status: 404, error: 'unknown owned session' };
        if (s.state === 'exited' || s.state === 'error' || s.stopping)
            return { ok: false, status: 409, error: 'session has ended' };
        if (this.hasPendingDecision(s)) {
            return { ok: false, status: 409, error: 'session is waiting on a permission/question — resolve that first' };
        }
        if (s.state !== 'idle' || s.inFlight)
            return { ok: false, status: 409, error: 'session is busy' };
        if (typeof text !== 'string' || text.trim().length === 0)
            return { ok: false, status: 400, error: 'text required' };
        s.inFlight = true;
        s.state = 'working';
        s.lastActivityAt = Date.now();
        s.input.push(userMessage(text.slice(0, MAX_TEXT)));
        this.audit('owned_prompt', { ownedId: id, claudeSessionId: s.claudeSessionId, chars: text.length, by });
        this.emit('change');
        return { ok: true };
    }
    interrupt(id, by) {
        const s = this.sessions.get(id);
        if (!s || s.state === 'exited' || s.state === 'error')
            return { ok: false };
        void s.q.interrupt().catch(() => undefined);
        this.audit('owned_interrupt', { ownedId: id, by });
        return { ok: true };
    }
    /**
     * Terminate a session for good (user pressed "Stop session"): close the input
     * stream and abort the current turn. The `consume` loop then ends on its own and
     * transitions the session to `exited` — that transition is the authoritative
     * signal the dashboard waits for (we never fake an ended state here).
     */
    stop(id, by) {
        const s = this.sessions.get(id);
        if (!s)
            return { ok: false, status: 404, error: 'unknown owned session' };
        if (s.state === 'exited' || s.state === 'error')
            return { ok: true }; // already ended — idempotent
        s.stopping = true;
        s.exitReason = s.exitReason ?? 'stopped';
        try {
            s.input.close();
        }
        catch {
            /* best effort */
        }
        void s.q.interrupt().catch(() => undefined);
        this.audit('owned_stop', { ownedId: id, claudeSessionId: s.claudeSessionId, by });
        this.emit('change');
        return { ok: true };
    }
    list() {
        return [...this.sessions.values()]
            .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
            .map((s) => this.view(s));
    }
    /** Terminate all owned sessions (shutdown). */
    disposeAll() {
        for (const s of this.sessions.values()) {
            try {
                s.input.close();
                void s.q.interrupt().catch(() => undefined);
            }
            catch {
                /* best effort */
            }
        }
    }
    /** True while any owned session's permission/question is awaiting a decision. */
    hasPendingDecision(s) {
        const sid = s.claudeSessionId ?? s.id;
        const permPending = this.permissions.list().some((r) => r.sessionId === sid && r.status === 'pending');
        const quesPending = this.questions.list().some((r) => r.sessionId === sid && r.status === 'pending');
        return permPending || quesPending;
    }
    /**
     * SDK permission bridge → existing phone card UI. AskUserQuestion becomes a
     * question card (answer returned via updatedInput); every other tool becomes
     * a permission card (allow/deny). A timeout is a deny — never a silent allow.
     */
    async bridge(id, toolName, toolInput, signal) {
        const s = this.sessions.get(id);
        if (!s)
            return { behavior: 'deny', message: 'session gone' };
        s.lastActivityAt = Date.now();
        const sessionId = s.claudeSessionId ?? s.id;
        if (toolName === 'AskUserQuestion') {
            const req = this.questions.create({
                origin: 'owned',
                ttlMs: DECISION_TTL_MS,
                sessionId,
                toolUseId: randomUUID(),
                cwd: s.cwd,
                toolInput,
            });
            if (!req)
                return { behavior: 'allow', updatedInput: toolInput };
            const outcome = await this.questions.waitForOutcome(req.id, DECISION_TTL_MS);
            if (signal.aborted)
                return { behavior: 'deny', message: 'interrupted' };
            if (outcome?.status === 'answered_phone' && outcome.answers) {
                return { behavior: 'allow', updatedInput: { ...toolInput, answers: outcome.answers } };
            }
            return { behavior: 'deny', message: 'No answer from Claude Control Center (timed out).' };
        }
        const req = this.permissions.create({
            origin: 'owned',
            ttlMs: DECISION_TTL_MS,
            sessionId,
            pid: null,
            cwd: s.cwd,
            toolName,
            toolInput,
        });
        const outcome = await this.permissions.waitForOutcome(req.id, DECISION_TTL_MS);
        if (signal.aborted)
            return { behavior: 'deny', message: 'interrupted' };
        if (outcome?.status === 'approved')
            return { behavior: 'allow' };
        return { behavior: 'deny', message: `Denied via Claude Control Center (${outcome?.status ?? 'timeout'}).` };
    }
    /** Consume the SDK message stream: drive state + accumulate output. */
    async consume(session) {
        try {
            for await (const msg of session.q) {
                session.lastActivityAt = Date.now();
                switch (msg.type) {
                    case 'system':
                        if (msg.subtype === 'init' && msg.session_id) {
                            session.claudeSessionId = msg.session_id;
                            if (session.state === 'starting')
                                session.state = 'working';
                        }
                        break;
                    case 'assistant': {
                        const text = extractText(msg.message?.content);
                        if (text) {
                            session.output.push({ role: 'assistant', text: text.slice(0, MAX_TEXT), at: Date.now() });
                            if (session.output.length > MAX_OUTPUT)
                                session.output.shift();
                        }
                        session.state = 'working';
                        break;
                    }
                    case 'result':
                        session.inFlight = false;
                        session.state = 'idle';
                        if (msg.subtype !== 'success') {
                            session.output.push({ role: 'result', text: `[${msg.subtype}]`, at: Date.now() });
                        }
                        break;
                    default:
                        break;
                }
                this.emit('change');
            }
            session.state = 'exited';
            session.exitReason = session.exitReason ?? 'stream ended';
        }
        catch (err) {
            session.state = 'error';
            session.exitReason = err instanceof Error ? err.message : String(err);
        }
        session.inFlight = false;
        this.audit('owned_ended', { ownedId: session.id, state: session.state, reason: session.exitReason });
        this.emit('change');
    }
    view(s) {
        return {
            id: s.id,
            cwd: s.cwd,
            project: s.project,
            claudeSessionId: s.claudeSessionId,
            state: s.state,
            createdAt: s.createdAt,
            lastActivityAt: s.lastActivityAt,
            exitReason: s.exitReason,
            busy: s.inFlight || s.stopping || s.state === 'working' || s.state === 'starting',
            output: s.output.slice(-40),
        };
    }
}
function extractText(content) {
    if (typeof content === 'string')
        return content;
    if (!Array.isArray(content))
        return '';
    return content
        .filter((b) => !!b && b.type === 'text')
        .map((b) => b.text)
        .join('');
}
//# sourceMappingURL=owned.js.map
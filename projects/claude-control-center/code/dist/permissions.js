import { EventEmitter } from 'node:events';
import { appendFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { basename, dirname } from 'node:path';
const MAX_ACTION_CHARS = 4000;
const MAX_HISTORY = 100;
const SWEEP_INTERVAL_MS = 2000;
/** Patterns that make a requested action worth a second look before approving. */
const RISK_RULES = [
    { re: /\bsudo\b|\bdoas\b/, flag: 'elevates privileges' },
    { re: /\brm\b[^|;&]*\s-[a-z]*[rf]/i, flag: 'recursive or forced delete' },
    { re: /(curl|wget)[^|;&]*\|\s*(ba|z|da)?sh\b/, flag: 'pipes remote script into a shell' },
    { re: /git\s+push[^|;&]*(--force|\s-f\b)/, flag: 'git force push' },
    { re: /chmod\s+([0-7]*7[0-7]*7|-R)|chown\s+-R/, flag: 'broad ownership/permission change' },
    { re: /\bmkfs\b|\bdd\s+(if|of)=|\/dev\/(sd|nvme|mmcblk)/, flag: 'raw disk operation' },
    { re: /\.env\b|id_rsa|id_ed25519|\.ssh\/|\bcredentials?\b|\bsecrets?\b|\btoken\b/i, flag: 'touches credentials or secrets' },
    { re: /npm\s+publish|twine\s+upload|cargo\s+publish/, flag: 'publishes a package' },
    { re: />+\s*\/etc\/|systemctl\s+(?!--user)/, flag: 'modifies system configuration' },
];
export function assessRisk(toolName, action, cwd) {
    const flags = RISK_RULES.filter((r) => r.re.test(action)).map((r) => r.flag);
    if ((toolName === 'Write' || toolName === 'Edit') && cwd && action && !action.startsWith(cwd)) {
        flags.push('writes outside the project directory');
    }
    return flags;
}
/** Build a human-readable description + the exact action string from a tool call. */
export function describeToolCall(toolName, toolInput) {
    const input = (toolInput ?? {});
    const str = (k) => (typeof input[k] === 'string' ? input[k] : null);
    switch (toolName) {
        case 'Bash':
            return { description: str('description') ?? 'Run shell command', action: str('command') ?? '' };
        case 'Write':
            return { description: 'Write file', action: str('file_path') ?? '' };
        case 'Edit':
        case 'MultiEdit':
        case 'NotebookEdit':
            return { description: 'Edit file', action: str('file_path') ?? str('notebook_path') ?? '' };
        case 'Read':
            return { description: 'Read file', action: str('file_path') ?? '' };
        case 'WebFetch':
        case 'WebSearch':
            return { description: 'Access the web', action: str('url') ?? str('query') ?? '' };
        default: {
            const description = toolName.startsWith('mcp__')
                ? `Use MCP tool ${toolName.replace(/^mcp__/, '').replace(/__/g, ' → ')}`
                : `Use tool ${toolName}`;
            let action;
            try {
                action = JSON.stringify(input);
            }
            catch {
                action = String(input);
            }
            return { description, action };
        }
    }
}
/**
 * Holds permission requests and their lifecycle.
 *
 * Safety invariants:
 * - every request starts (and stays) "pending" until an explicit decision arrives;
 * - nothing in this class ever executes an action — it only records decisions;
 * - a request that is never decided becomes "expired", which callers translate
 *   into "no opinion" (Claude falls back to its normal interactive prompt).
 */
export class PermissionManager extends EventEmitter {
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
        const { description, action } = describeToolCall(input.toolName, input.toolInput);
        const cwd = input.cwd ?? null;
        const now = Date.now();
        const request = {
            id: randomUUID(),
            origin: input.origin,
            createdAt: now,
            expiresAt: now + input.ttlMs,
            status: 'pending',
            sessionId: input.sessionId ?? null,
            pid: input.pid ?? null,
            cwd,
            project: cwd ? basename(cwd) : null,
            toolName: input.toolName,
            description,
            action: action.slice(0, MAX_ACTION_CHARS),
            riskFlags: assessRisk(input.toolName, action, cwd),
            decidedAt: null,
            decidedBy: null,
        };
        this.requests.set(request.id, request);
        this.order.push(request.id);
        this.trim();
        this.audit('created', request);
        this.emit('change');
        return request;
    }
    /** Returns the updated request, or null when it does not exist / is no longer pending. */
    decide(id, decision, decidedBy) {
        const request = this.requests.get(id);
        if (!request || request.status !== 'pending' || Date.now() >= request.expiresAt)
            return null;
        request.status = decision;
        request.decidedAt = Date.now();
        request.decidedBy = decidedBy;
        this.audit('decided', request);
        this.notify(id);
        this.emit('change');
        return request;
    }
    /**
     * A turn-boundary lifecycle event from a session (UserPromptSubmit, Stop,
     * SessionEnd, SessionStart, idle_prompt) proves no permission prompt is open
     * in its terminal — so any request of that session that had EXPIRED to the
     * terminal has been dealt with there. Transitions are monotonic:
     * expired → resolved_terminal only. "pending" is never touched — it is owned
     * by the live hook long-poll and resolves solely via decide() or expiry.
     * The actual terminal decision (allow/deny) is not observable without an
     * additional hook, so it is recorded honestly as unknown.
     */
    resolveExpiredForSession(sessionId, trigger) {
        if (!sessionId)
            return 0;
        let resolved = 0;
        for (const request of this.requests.values()) {
            if (request.sessionId === sessionId && request.status === 'expired') {
                request.status = 'resolved_terminal';
                request.decidedAt = Date.now();
                request.decidedBy = `terminal (${trigger})`;
                this.audit('resolved', request);
                resolved++;
            }
        }
        if (resolved > 0)
            this.emit('change');
        return resolved;
    }
    /**
     * Resolves once the request leaves "pending" (decision or expiry), or after
     * timeoutMs — in which case the request is expired so stale ALLOW buttons on
     * the dashboard cannot decide a prompt that already fell back to the terminal.
     */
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
    /** Pending first (oldest on top), then decided/expired history, newest first. */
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
        request.decidedBy = 'expiry';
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
                break; // never drop pending requests
            this.order.shift();
            if (id)
                this.requests.delete(id);
        }
    }
    audit(event, r) {
        const entry = {
            ts: new Date().toISOString(),
            event,
            id: r.id,
            origin: r.origin,
            sessionId: r.sessionId,
            pid: r.pid,
            project: r.project,
            cwd: r.cwd,
            toolName: r.toolName,
            action: r.action.slice(0, 500),
            status: r.status,
            ...(r.decidedBy ? { decidedBy: r.decidedBy } : {}),
        };
        // Fire-and-forget append; audit failures must never break the decision flow.
        this.auditReady
            .then(() => appendFile(this.auditPath, JSON.stringify(entry) + '\n'))
            .catch((err) => console.error('[audit] write failed:', err));
    }
}
//# sourceMappingURL=permissions.js.map
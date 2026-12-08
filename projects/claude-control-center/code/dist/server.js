import { createServer } from 'node:http';
import { readFile, appendFile } from 'node:fs/promises';
import { existsSync, statSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ClaudeDiscovery } from './discovery.js';
import { PermissionManager } from './permissions.js';
import { QuestionManager } from './questions.js';
import { OwnedSessionManager } from './owned.js';
import { SessionRegistry } from './registry.js';
import { Auth, isLoopback, originOk } from './auth.js';
import { getBindAddresses } from './net.js';
const PORT = Number(process.env.PORT ?? 8600);
const POLL_INTERVAL_MS = 2000;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = join(ROOT, 'public');
const DATA_DIR = resolveDataDir();
const AUDIT_PATH = join(DATA_DIR, 'permission-audit.jsonl');
const REGISTRY_STATE_PATH = join(DATA_DIR, 'registry-state.json');
const SECRET_PATH = join(DATA_DIR, 'dashboard-secret');
/**
 * Per-user runtime data directory. Kept OUT of the source tree so the app can be
 * installed/updated independently of user state. Order: CCC_DATA_DIR env →
 * $XDG_DATA_HOME/claude-control-center → ~/.local/share/claude-control-center.
 * One-time, NON-DESTRUCTIVE migration from a legacy in-repo ./data (copy, never
 * delete) so upgrading keeps the phone paired (same secret) and the registry intact.
 */
function resolveDataDir() {
    const target = process.env.CCC_DATA_DIR ||
        join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'claude-control-center');
    mkdirSync(target, { recursive: true });
    const legacy = join(ROOT, 'data');
    if (legacy !== target && existsSync(legacy)) {
        for (const name of ['dashboard-secret', 'registry-state.json', 'permission-audit.jsonl']) {
            const from = join(legacy, name);
            const to = join(target, name);
            if (existsSync(from) && !existsSync(to)) {
                try {
                    copyFileSync(from, to);
                    console.log(`[data] migrated ${name} from ${legacy} → ${target}`);
                }
                catch (err) {
                    console.error(`[data] migration of ${name} failed:`, err);
                }
            }
        }
    }
    return target;
}
/**
 * Path to the Claude Code CLI used by Resume (Tier 3A). Owned sessions do NOT need
 * this (the Agent SDK bundles its own binary). Order: CCC_CLAUDE_BIN env →
 * `claude` on PATH → null (Resume then returns an actionable error). Never throws.
 */
function resolveClaudeBin() {
    const env = process.env.CCC_CLAUDE_BIN;
    if (env && existsSync(env))
        return env;
    const found = spawnSync('sh', ['-c', 'command -v claude'], { encoding: 'utf8' });
    const p = (found.stdout || '').trim();
    return p && existsSync(p) ? p : null;
}
/** POSTs that mutate state — subject to the CSRF Origin check. */
const STATE_CHANGING_POSTS = new Set([
    '/api/permissions/decide',
    '/api/questions/answer',
    '/api/sessions/resume',
    '/api/auth/rotate',
    '/api/owned/launch',
    '/api/owned/prompt',
    '/api/owned/interrupt',
    '/api/owned/stop',
]);
/** How long a hook-originated request may stay pending before Claude falls back to its terminal prompt. */
const HOOK_WAIT_DEFAULT_MS = 60_000;
const HOOK_WAIT_MAX_MS = 240_000;
const TEST_TTL_MS = 5 * 60_000;
const MAX_BODY_BYTES = 128 * 1024;
/** Allowlist of static files — nothing else on disk is ever served. */
const STATIC_FILES = {
    '/': { path: 'index.html', type: 'text/html; charset=utf-8' },
    '/index.html': { path: 'index.html', type: 'text/html; charset=utf-8' },
    '/style.css': { path: 'style.css', type: 'text/css; charset=utf-8' },
    '/app.js': { path: 'app.js', type: 'text/javascript; charset=utf-8' },
    '/pair': { path: 'pair.html', type: 'text/html; charset=utf-8' },
};
const auth = new Auth(SECRET_PATH);
const discovery = new ClaudeDiscovery();
const permissions = new PermissionManager(AUDIT_PATH);
const questions = new QuestionManager(AUDIT_PATH);
const registry = new SessionRegistry();
/** Append a Tier 3B (owned-session) audit line — same log, distinct kind. */
function auditOwned(event, data) {
    appendFile(AUDIT_PATH, JSON.stringify({ ts: new Date().toISOString(), kind: 'owned', event, ...data }) + '\n').catch((err) => console.error('[audit] owned write failed:', err));
}
const owned = new OwnedSessionManager(permissions, questions, auditOwned);
let latest = null;
const sseClients = new Set();
function broadcast(event, data) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of sseClients)
        client.write(payload);
}
/**
 * Monotonic sequence per stream: every emitted payload (SSE or GET) carries a
 * strictly increasing seq, so a client can discard anything older than what it
 * has already applied — a stale event can never resurrect a resolved card.
 */
let permSeq = 0;
let quesSeq = 0;
const permPayload = () => ({ requests: permissions.list(), seq: ++permSeq });
const quesPayload = () => ({ requests: questions.list(), seq: ++quesSeq });
permissions.on('change', () => broadcast('permissions', permPayload()));
questions.on('change', () => broadcast('questions', quesPayload()));
registry.on('change', () => broadcast('registry', { sessions: registry.list() }));
let ownedSeq = 0;
const ownedPayload = () => ({ sessions: owned.list(), seq: ++ownedSeq });
owned.on('change', () => broadcast('owned', ownedPayload()));
registry.on('resumed', (info) => {
    auditResume('rebound', info.sessionId, { pid: info.pid });
});
async function poll() {
    try {
        latest = await discovery.scan();
        broadcast('snapshot', latest);
        registry.updateProcesses(latest.processes);
        void registry.scanTranscripts();
    }
    catch (err) {
        console.error('[poll] scan failed:', err);
    }
}
/** Best-effort PID for a hook event: unique non-child session in the same cwd. */
function matchPid(cwd) {
    if (!cwd || !latest)
        return null;
    const candidates = latest.processes.filter((p) => !p.isChild && p.cwd === cwd);
    return candidates.length === 1 ? (candidates[0]?.pid ?? null) : null;
}
function sendJson(res, status, body) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(body));
}
async function readJsonBody(req) {
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) {
        throw new Error('content-type must be application/json');
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES)
            throw new Error('body too large');
        chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    return raw ? JSON.parse(raw) : {};
}
function clientAddress(req) {
    return (req.socket.remoteAddress ?? 'unknown').replace(/^::ffff:/, '');
}
/**
 * POST /api/permissions/decide — {id, decision: "allow"|"deny"}.
 * The only way a request leaves "pending" other than expiry. Explicit by design.
 */
async function handleDecide(req, res) {
    const body = (await readJsonBody(req));
    const id = typeof body.id === 'string' ? body.id : null;
    const decision = body.decision === 'allow' ? 'approved' : body.decision === 'deny' ? 'denied' : null;
    if (!id || !decision) {
        sendJson(res, 400, { error: 'expected {id: string, decision: "allow"|"deny"}' });
        return;
    }
    const updated = permissions.decide(id, decision, clientAddress(req));
    if (!updated) {
        sendJson(res, 409, { error: 'request not found or no longer pending' });
        return;
    }
    sendJson(res, 200, { request: updated });
}
/**
 * POST /api/test/permission-request — creates a MOCK pending request so the UI
 * and audit flow can be exercised. Nothing is ever executed from these; they
 * are plain records tagged origin:"test".
 */
async function handleTestRequest(req, res) {
    const body = (await readJsonBody(req));
    const toolName = typeof body.toolName === 'string' ? body.toolName : 'Bash';
    const command = typeof body.command === 'string' ? body.command : 'npm install @example/package';
    // Borrow a real detected session for realistic cwd/PID; the TEST badge marks it as mock.
    const sample = latest?.processes.find((p) => !p.isChild) ?? null;
    const request = permissions.create({
        origin: 'test',
        ttlMs: TEST_TTL_MS,
        sessionId: null,
        pid: sample?.pid ?? null,
        cwd: sample?.cwd ?? null,
        toolName,
        toolInput: toolName === 'Bash' ? { command, description: 'Test permission request (mock)' } : body,
    });
    sendJson(res, 201, { request });
}
/**
 * POST /api/hook/permission-request — ingestion point for a Claude Code
 * PermissionRequest (or PreToolUse) hook. Long-polls until the user decides on
 * the dashboard, then answers with the official hook output schema. The two
 * events use different dialects (verified against the 2.1.183 binary and
 * https://code.claude.com/docs/en/hooks.md "PermissionRequest decision control"):
 *   PermissionRequest → {"hookSpecificOutput": {..., "decision": {"behavior": "allow" | "deny", ...}}}
 *   PreToolUse        → {"hookSpecificOutput": {..., "permissionDecision": "allow" | "deny", ...}}
 *   expired/undecided → {}  (no opinion — Claude shows its normal interactive prompt)
 *
 * Receiving an event NEVER causes execution: with no explicit decision the
 * response is always the empty fall-through.
 */
async function handleHookRequest(req, res, url) {
    const body = (await readJsonBody(req));
    const toolName = typeof body.tool_name === 'string' ? body.tool_name : null;
    if (!toolName) {
        sendJson(res, 400, { error: 'expected Claude Code hook JSON with tool_name' });
        return;
    }
    if (toolName === 'AskUserQuestion') {
        // Questions are handled by the Tier 2A PreToolUse flow. When that window
        // expires, the tool also reaches permission evaluation; holding it here
        // again would stack a second delay before the terminal dialog. No opinion
        // → the native question dialog appears immediately. No card is created.
        sendJson(res, 200, {});
        return;
    }
    const hookEventName = typeof body.hook_event_name === 'string' ? body.hook_event_name : 'PermissionRequest';
    const cwd = typeof body.cwd === 'string' ? body.cwd : null;
    const waitMs = Math.min(HOOK_WAIT_MAX_MS, Math.max(1000, Number(url.searchParams.get('wait_ms')) || HOOK_WAIT_DEFAULT_MS));
    const request = permissions.create({
        origin: 'hook',
        ttlMs: waitMs,
        sessionId: typeof body.session_id === 'string' ? body.session_id : null,
        pid: matchPid(cwd),
        cwd,
        toolName,
        toolInput: body.tool_input,
    });
    registry.notePermission(request.sessionId, 'pending');
    const outcome = await permissions.waitForOutcome(request.id, waitMs);
    if (outcome && outcome.status !== 'pending') {
        registry.notePermission(request.sessionId, outcome.status);
    }
    // PermissionRequest hooks only accept the `decision` object; `permissionDecision`
    // is PreToolUse-only and is silently ignored on this event.
    const isPermissionRequest = hookEventName === 'PermissionRequest';
    if (outcome?.status === 'approved') {
        const reason = `Approved via Claude Control Center by ${outcome.decidedBy}`;
        sendJson(res, 200, {
            hookSpecificOutput: isPermissionRequest
                ? { hookEventName, decision: { behavior: 'allow' } }
                : { hookEventName, permissionDecision: 'allow', permissionDecisionReason: reason },
        });
    }
    else if (outcome?.status === 'denied') {
        const reason = `Denied via Claude Control Center by ${outcome.decidedBy}`;
        sendJson(res, 200, {
            hookSpecificOutput: isPermissionRequest
                ? { hookEventName, decision: { behavior: 'deny', message: reason } }
                : { hookEventName, permissionDecision: 'deny', permissionDecisionReason: reason },
        });
    }
    else {
        // Expired or gone: no opinion — the session shows its normal prompt.
        // A timeout is NEVER treated as an approval.
        sendJson(res, 200, {});
    }
}
/** Hook wait for questions: longer than permissions — reading options takes time. */
const QUESTION_WAIT_DEFAULT_MS = 120_000;
const QUESTION_WAIT_MAX_MS = 240_000;
/* ---------- Tier 3A: explicit manual resume ---------- */
/** Fixed executables — resolved at startup, never influenced by request input. */
const CLAUDE_BIN = resolveClaudeBin();
const TERMINAL_BIN = process.env.CCC_TERMINAL_BIN || 'gnome-terminal';
/** SessionStart must rebind within this window or the attempt is marked failed. */
const RESUME_REBIND_TIMEOUT_MS = 30_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function auditResume(event, sessionId, extra = {}) {
    const entry = { ts: new Date().toISOString(), kind: 'resume', event, sessionId, ...extra };
    appendFile(AUDIT_PATH, JSON.stringify(entry) + '\n').catch((err) => console.error('[audit] write failed:', err));
}
/**
 * POST /api/sessions/resume — body is exactly {sessionId}. The session id must
 * be a UUID already known to the registry; every spawn argument is a server-side
 * constant or a validated registry field. Nothing else is accepted from the
 * client — no commands, no paths, no arguments.
 */
async function handleResume(req, res) {
    const body = (await readJsonBody(req));
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
    const by = clientAddress(req);
    const refuse = (status, reason) => {
        auditResume('refused', sessionId || '(invalid)', { reason, by });
        sendJson(res, status, { error: reason });
    };
    if (!UUID_RE.test(sessionId))
        return refuse(400, 'sessionId must be a UUID');
    if (!CLAUDE_BIN) {
        return refuse(503, 'Claude Code CLI not found — install it (claude --version) or set CCC_CLAUDE_BIN');
    }
    auditResume('requested', sessionId, { by });
    const record = registry.getRecord(sessionId);
    if (!record)
        return refuse(404, 'unknown session — not in registry');
    // Strict fork guard. Only sessions whose END we actually witnessed are
    // resumable: a scan-only "unknown" record could belong to a live process
    // that has never emitted a hook, and cwd is never evidence of liveness.
    if (record.pid !== null && existsSync(`/proc/${record.pid}`)) {
        return refuse(409, `session is live (PID ${record.pid}) — resume refused`);
    }
    if (record.state !== 'exited') {
        return refuse(409, `session state is "${record.state}", not "exited" — cannot prove it ended`);
    }
    if (record.resumeStatus === 'spawning') {
        return refuse(409, 'a resume for this session is already in flight');
    }
    if (!record.transcriptPath || !existsSync(record.transcriptPath)) {
        return refuse(409, 'transcript no longer exists — nothing to resume');
    }
    // Downtime guards: the registry may have missed a resume that happened while
    // the CCC server was not running. Refuse when any live process references the
    // session id, or when the transcript changed after the witnessed end.
    if (latest?.processes.some((p) => p.command.includes(sessionId))) {
        return refuse(409, 'a live process references this session id — resume refused');
    }
    if (record.endedAt !== null && statSync(record.transcriptPath).mtimeMs > record.endedAt + 15_000) {
        return refuse(409, 'transcript was modified after the witnessed end — cannot prove the session is free');
    }
    const cwd = record.launchCwd && existsSync(record.launchCwd) && statSync(record.launchCwd).isDirectory()
        ? record.launchCwd
        : process.env.HOME ?? '/';
    registry.markResumeSpawning(sessionId);
    const child = spawn(TERMINAL_BIN, [`--working-directory=${cwd}`, '--', CLAUDE_BIN, '--resume', sessionId], { detached: true, stdio: 'ignore' });
    child.on('error', (err) => {
        registry.markResumeFailed(sessionId);
        auditResume('failed', sessionId, { reason: `spawn error: ${err.message}` });
    });
    child.on('exit', (code) => {
        // gnome-terminal exits immediately after handing off to its server;
        // a non-zero code means the window could not be opened.
        if (code !== 0) {
            registry.markResumeFailed(sessionId);
            auditResume('failed', sessionId, { reason: `terminal launcher exited with code ${code}` });
        }
    });
    child.unref();
    auditResume('spawned', sessionId, { cwd, by });
    setTimeout(() => {
        const current = registry.getRecord(sessionId);
        if (current?.resumeStatus === 'spawning') {
            registry.markResumeFailed(sessionId);
            auditResume('failed', sessionId, { reason: 'no SessionStart rebind within timeout' });
        }
    }, RESUME_REBIND_TIMEOUT_MS).unref();
    sendJson(res, 202, { status: 'spawning', sessionId });
}
/**
 * POST /api/hook/question — ingestion for a PreToolUse hook on AskUserQuestion.
 * Long-polls for a dashboard answer, then replies in the official PreToolUse
 * schema with `updatedInput` echoing the original questions plus `answers`.
 * Expiry → {} → the normal terminal dialog appears. Answers are never invented.
 */
async function handleQuestionHook(req, res, url) {
    const body = (await readJsonBody(req));
    const sessionId = typeof body.session_id === 'string' ? body.session_id : null;
    const waitMs = Math.min(QUESTION_WAIT_MAX_MS, Math.max(1000, Number(url.searchParams.get('wait_ms')) || QUESTION_WAIT_DEFAULT_MS));
    const request = questions.create({
        origin: 'hook',
        ttlMs: waitMs,
        sessionId,
        toolUseId: typeof body.tool_use_id === 'string' ? body.tool_use_id : null,
        cwd: typeof body.cwd === 'string' ? body.cwd : null,
        toolInput: body.tool_input,
    });
    if (!request) {
        sendJson(res, 400, { error: 'expected AskUserQuestion hook JSON with tool_input.questions' });
        return;
    }
    registry.noteQuestion(sessionId, 'pending');
    const outcome = await questions.waitForOutcome(request.id, waitMs);
    if (outcome?.status === 'answered_phone' && outcome.answers) {
        registry.noteQuestion(sessionId, 'answered');
        const original = (outcome.rawToolInput ?? {});
        sendJson(res, 200, {
            hookSpecificOutput: {
                hookEventName: 'PreToolUse',
                permissionDecision: 'allow',
                permissionDecisionReason: `Answered via Claude Control Center by ${outcome.decidedBy}`,
                updatedInput: { ...original, answers: outcome.answers },
            },
        });
    }
    else {
        if (outcome?.status === 'expired')
            registry.noteQuestion(sessionId, 'expired');
        // No decision: empty object → the terminal shows its normal dialog.
        sendJson(res, 200, {});
    }
}
/**
 * Auth gate — runs before any route handler and never touches route logic.
 * Returns true to proceed, or writes a response and returns false.
 *
 * Boundary: loopback (hooks + the local desktop browser) is fully trusted;
 * non-loopback (Tailscale) needs the paired cookie. Hook and test endpoints are
 * loopback-only regardless. Trust is decided by the real socket address, never
 * by a client-supplied header.
 */
function authorize(req, res, url) {
    const path = url.pathname;
    const loopback = isLoopback(req);
    if (path.startsWith('/api/hook/')) {
        if (loopback)
            return true;
        sendJson(res, 403, { error: 'hook endpoints are loopback-only' });
        return false;
    }
    if (path.startsWith('/api/test/')) {
        if (loopback)
            return true;
        sendJson(res, 403, { error: 'test endpoints are loopback-only' });
        return false;
    }
    if (loopback)
        return true; // local browser is trusted like the hooks
    // Non-loopback bootstrap: the pairing page and the token-exchange endpoint
    // must be reachable before a cookie exists. /api/auth validates the posted
    // token itself, so it needs no cookie.
    if (path === '/pair' || (path === '/api/auth' && req.method === 'POST'))
        return true;
    if (auth.matches(auth.cookieToken(req))) {
        if (req.method === 'POST' && STATE_CHANGING_POSTS.has(path) && !originOk(req)) {
            sendJson(res, 403, { error: 'cross-origin request rejected' });
            return false;
        }
        return true;
    }
    // Unauthenticated Tailscale request.
    if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
        res.writeHead(302, { Location: '/pair' }).end();
        return false;
    }
    sendJson(res, 401, { error: 'authentication required — open /pair' });
    return false;
}
async function handle(req, res) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!authorize(req, res, url))
        return;
    if (req.method === 'POST') {
        try {
            if (url.pathname === '/api/permissions/decide')
                return await handleDecide(req, res);
            if (url.pathname === '/api/test/permission-request')
                return await handleTestRequest(req, res);
            if (url.pathname === '/api/hook/permission-request')
                return await handleHookRequest(req, res, url);
            if (url.pathname === '/api/hook/lifecycle-event') {
                // Fire-and-forget ingest — never blocks the session that sent it.
                const body = (await readJsonBody(req));
                registry.ingest(body);
                // Turn-boundary events prove no permission prompt is open in this
                // session's terminal — reconcile cards that expired to the terminal.
                const ev = body.hook_event_name;
                const isBoundary = ev === 'UserPromptSubmit' || ev === 'Stop' || ev === 'SessionEnd' || ev === 'SessionStart' ||
                    (ev === 'Notification' && body.notification_type === 'idle_prompt');
                if (isBoundary) {
                    permissions.resolveExpiredForSession(body.session_id ?? null, ev === 'Notification' ? 'idle_prompt' : ev);
                }
                res.writeHead(204).end();
                return;
            }
            if (url.pathname === '/api/auth') {
                // Token exchange: validate the pairing token, set the auth cookie.
                const body = (await readJsonBody(req));
                const token = typeof body.token === 'string' ? body.token : '';
                if (!auth.matches(token)) {
                    sendJson(res, 401, { error: 'invalid pairing token' });
                    return;
                }
                res.writeHead(200, {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'Set-Cookie': auth.setCookieHeader(),
                });
                res.end(JSON.stringify({ ok: true }));
                return;
            }
            if (url.pathname === '/api/auth/rotate') {
                // Authenticated (passed the gate): rotate the secret, drop this cookie.
                auth.rotate();
                console.log('[auth] secret rotated — all existing cookies invalidated');
                printPairing();
                res.writeHead(200, {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'Set-Cookie': auth.clearCookieHeader(),
                });
                res.end(JSON.stringify({ ok: true, rotated: true }));
                return;
            }
            if (url.pathname === '/api/owned/launch') {
                // Tier 3B: launch a controller-owned session. Body: {cwd, prompt}.
                const body = (await readJsonBody(req));
                const cwd = typeof body.cwd === 'string' ? body.cwd : '';
                const prompt = typeof body.prompt === 'string' ? body.prompt : '';
                const result = owned.launch(cwd, prompt, clientAddress(req));
                if (!result.ok) {
                    sendJson(res, 400, { error: result.error });
                    return;
                }
                sendJson(res, 201, { session: result.view });
                return;
            }
            if (url.pathname === '/api/owned/prompt') {
                // Send a follow-up prompt to an idle owned session. Body: {id, text}.
                const body = (await readJsonBody(req));
                const id = typeof body.id === 'string' ? body.id : '';
                const text = typeof body.text === 'string' ? body.text : '';
                const result = owned.sendPrompt(id, text, clientAddress(req));
                if (!result.ok) {
                    sendJson(res, result.status, { error: result.error });
                    return;
                }
                sendJson(res, 202, { status: 'accepted' });
                return;
            }
            if (url.pathname === '/api/owned/interrupt') {
                const body = (await readJsonBody(req));
                const id = typeof body.id === 'string' ? body.id : '';
                const result = owned.interrupt(id, clientAddress(req));
                sendJson(res, result.ok ? 200 : 404, result.ok ? { ok: true } : { error: 'not found or ended' });
                return;
            }
            if (url.pathname === '/api/owned/stop') {
                // Terminate an owned session for good. Body: {id}. The session's real
                // 'exited' state then arrives over the owned SSE stream.
                const body = (await readJsonBody(req));
                const id = typeof body.id === 'string' ? body.id : '';
                const result = owned.stop(id, clientAddress(req));
                if (!result.ok) {
                    sendJson(res, result.status, { error: result.error });
                    return;
                }
                sendJson(res, 202, { status: 'stopping' });
                return;
            }
            if (url.pathname === '/api/sessions/resume')
                return await handleResume(req, res);
            if (url.pathname === '/api/hook/question')
                return await handleQuestionHook(req, res, url);
            if (url.pathname === '/api/hook/question-answered') {
                // PostToolUse(AskUserQuestion): the question was consumed on some surface.
                const body = (await readJsonBody(req));
                const updated = questions.noteToolCompleted(typeof body.session_id === 'string' ? body.session_id : null, typeof body.tool_use_id === 'string' ? body.tool_use_id : null, body.tool_response);
                if (updated?.status === 'answered_terminal') {
                    registry.noteQuestion(updated.sessionId, 'answered');
                }
                res.writeHead(204).end();
                return;
            }
            if (url.pathname === '/api/questions/answer') {
                const body = (await readJsonBody(req));
                const id = typeof body.id === 'string' ? body.id : null;
                const answers = body.answers && typeof body.answers === 'object' ? body.answers : null;
                if (!id || !answers) {
                    sendJson(res, 400, { error: 'expected {id: string, answers: {questionText: value}}' });
                    return;
                }
                const updated = questions.answer(id, answers, clientAddress(req));
                if (!updated) {
                    sendJson(res, 409, { error: 'request not found, no longer pending, or answers incomplete' });
                    return;
                }
                sendJson(res, 200, { request: updated });
                return;
            }
            if (url.pathname === '/api/test/question') {
                const request = questions.create({
                    origin: 'test',
                    ttlMs: 5 * 60_000,
                    sessionId: null,
                    toolUseId: `test-${Date.now()}`,
                    cwd: latest?.processes.find((p) => !p.isChild)?.cwd ?? null,
                    toolInput: {
                        questions: [{
                                question: 'Test question (mock): which color scheme should the new page use?',
                                header: 'Theme',
                                options: [
                                    { label: 'Dark', description: 'Matches the existing dashboard' },
                                    { label: 'Light', description: 'Better for daylight reading' },
                                ],
                                multiSelect: false,
                            }],
                    },
                });
                sendJson(res, 201, { request });
                return;
            }
        }
        catch (err) {
            sendJson(res, 400, { error: err instanceof Error ? err.message : 'bad request' });
            return;
        }
        sendJson(res, 404, { error: 'not found' });
        return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendJson(res, 405, { error: 'method not allowed' });
        return;
    }
    if (url.pathname === '/api/sessions') {
        sendJson(res, 200, latest ?? (await discovery.scan()));
        return;
    }
    if (url.pathname === '/api/permissions') {
        sendJson(res, 200, permPayload());
        return;
    }
    if (url.pathname === '/api/registry') {
        sendJson(res, 200, { sessions: registry.list() });
        return;
    }
    if (url.pathname === '/api/questions') {
        sendJson(res, 200, quesPayload());
        return;
    }
    if (url.pathname === '/api/owned') {
        sendJson(res, 200, ownedPayload());
        return;
    }
    if (url.pathname === '/api/health') {
        sendJson(res, 200, { ok: true, uptimeSec: Math.round(process.uptime()) });
        return;
    }
    if (url.pathname === '/api/events') {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-store',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
        });
        res.write('retry: 3000\n\n');
        if (latest)
            res.write(`event: snapshot\ndata: ${JSON.stringify(latest)}\n\n`);
        res.write(`event: permissions\ndata: ${JSON.stringify(permPayload())}\n\n`);
        res.write(`event: questions\ndata: ${JSON.stringify(quesPayload())}\n\n`);
        res.write(`event: owned\ndata: ${JSON.stringify(ownedPayload())}\n\n`);
        res.write(`event: registry\ndata: ${JSON.stringify({ sessions: registry.list() })}\n\n`);
        sseClients.add(res);
        req.on('close', () => sseClients.delete(res));
        return;
    }
    const file = STATIC_FILES[url.pathname];
    if (file) {
        try {
            const content = await readFile(join(PUBLIC_DIR, file.path));
            res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': 'no-cache' });
            res.end(content);
        }
        catch {
            res.writeHead(500).end('failed to read asset');
        }
        return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
}
/** Print the one-time pairing URL to the CONSOLE only (never to logs/audit). */
let pairingIp = null;
function printPairing() {
    if (!pairingIp) {
        console.log('[auth] no Tailscale interface — pair from a loopback browser, or set one up to pair a phone');
        return;
    }
    console.log('[auth] To pair a phone, open this once (token is in the URL fragment, never sent to the server):');
    console.log(`[auth]   http://${pairingIp}:${PORT}/pair#${auth.token}`);
}
async function main() {
    await registry.init(REGISTRY_STATE_PATH);
    await poll();
    const pollTimer = setInterval(poll, POLL_INTERVAL_MS);
    // SSE heartbeat so proxies/phones don't silently drop quiet connections.
    const heartbeatTimer = setInterval(() => {
        for (const client of sseClients)
            client.write(': ping\n\n');
    }, 15000);
    const { addresses, tailscaleIp } = getBindAddresses();
    const servers = addresses.map((address) => {
        const server = createServer((req, res) => {
            handle(req, res).catch((err) => {
                console.error('[http] handler error:', err);
                if (!res.headersSent)
                    res.writeHead(500);
                res.end();
            });
        });
        server.on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`[http] ${address}:${PORT} is already in use — is another instance running?`);
                process.exit(1);
            }
            throw err;
        });
        server.listen(PORT, address, () => {
            console.log(`[http] listening on http://${address}:${PORT}`);
        });
        return server;
    });
    if (tailscaleIp) {
        console.log(`[net] Tailscale detected — dashboard reachable on your tailnet at http://${tailscaleIp}:${PORT}`);
    }
    else if (!process.env.HOST) {
        console.log('[net] no Tailscale interface found — bound to localhost only');
    }
    console.log(`[audit] permission decisions are logged to ${AUDIT_PATH}`);
    pairingIp = tailscaleIp;
    printPairing();
    const shutdown = () => {
        clearInterval(pollTimer);
        clearInterval(heartbeatTimer);
        permissions.dispose();
        questions.dispose();
        owned.disposeAll();
        registry.saveNow();
        for (const client of sseClients)
            client.end();
        for (const server of servers)
            server.close();
        // Give sockets a moment to close, then force-exit.
        setTimeout(() => process.exit(0), 500).unref();
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
main().catch((err) => {
    console.error('fatal:', err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map
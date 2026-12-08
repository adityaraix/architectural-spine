import { EventEmitter } from 'node:events';
import { readFileSync, readlinkSync, existsSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { readdir, stat, open } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { homedir } from 'node:os';
const PROJECTS_DIR = join(homedir(), '.claude', 'projects');
/** Historical transcripts younger than this are shown as resumable candidates. */
const SCAN_MAX_AGE_MS = 7 * 24 * 3600_000;
const SCAN_MAX_SESSIONS = 20;
const MAX_RECORDS = 200;
/** Fields the ingest path accepts — anything else from a hook payload is dropped. */
const CONTENT_FIELDS = new Set(['prompt', 'last_assistant_message', 'message', 'tool_input', 'tool_response']);
function isClaudeExe(exe) {
    if (!exe)
        return false;
    const base = basename(exe);
    return base === 'claude' || base === 'claude.exe';
}
/** Raw starttime field from /proc/<pid>/stat — a stable identity for a PID incarnation. */
function readStartTicks(pid) {
    try {
        const content = readFileSync(`/proc/${pid}/stat`, 'utf8');
        return content.slice(content.lastIndexOf(')') + 2).split(' ')[19] ?? null;
    }
    catch {
        return null;
    }
}
function isClaudePid(pid) {
    try {
        return isClaudeExe(readlinkSync(`/proc/${pid}/exe`));
    }
    catch {
        return false;
    }
}
function readTty(pid) {
    try {
        const target = readlinkSync(`/proc/${pid}/fd/0`);
        return target.startsWith('/dev/pts/') ? target.replace('/dev/', '') : null;
    }
    catch {
        return null;
    }
}
function isVscodeExe(exe) {
    return !!exe && /\/extensions\/anthropic\.claude-code-/.test(exe);
}
/**
 * Extract ONLY session metadata (cwd, version) from the first few lines of a
 * transcript. Never touches message content: we parse whole lines as JSON and
 * read two whitelisted scalar fields.
 */
async function readTranscriptMeta(path) {
    let handle;
    try {
        handle = await open(path, 'r');
        const buf = Buffer.alloc(8192);
        const { bytesRead } = await handle.read(buf, 0, buf.length, 0);
        for (const line of buf.toString('utf8', 0, bytesRead).split('\n').slice(0, 12)) {
            try {
                const obj = JSON.parse(line);
                if (typeof obj.cwd === 'string')
                    return { cwd: obj.cwd };
            }
            catch {
                // partial last line or non-JSON — ignore
            }
        }
    }
    catch {
        // unreadable — fine
    }
    finally {
        await handle?.close();
    }
    return { cwd: null };
}
/**
 * Session registry — the stable, session_id-keyed view of Claude conversations.
 *
 * Fed by (in order of authority):
 *  1. lifecycle hook events (SessionStart/UserPromptSubmit/Stop/SessionEnd/Notification),
 *     which also bind session_id -> PID via the forwarder's ancestor chain;
 *  2. permission events from the existing PermissionRequest flow;
 *  3. the /proc process watcher as the crash/SIGKILL backstop;
 *  4. a metadata-only transcript scan for historical (resumable) sessions.
 */
export class SessionRegistry extends EventEmitter {
    records = new Map();
    lastScanAt = 0;
    statePath = null;
    saveTimer = null;
    /**
     * Load persisted metadata, reconcile against /proc, then fill gaps from the
     * transcript scan. A persisted PID is NEVER trusted as-is: it must still
     * exist, still be a Claude executable, and match the start-ticks captured at
     * bind time (PID reuse); otherwise the binding is dropped, and a live-state
     * record is downgraded to exited/process_died — the process is provably gone.
     */
    async init(statePath) {
        this.statePath = statePath;
        try {
            const doc = JSON.parse(readFileSync(statePath, 'utf8'));
            if (doc.version === 1 && Array.isArray(doc.sessions)) {
                for (const raw of doc.sessions)
                    this.restore(raw);
                console.log(`[registry] restored ${this.records.size} session records from ${statePath}`);
            }
        }
        catch {
            // No file yet or unreadable — start fresh.
        }
        this.on('change', () => this.scheduleSave());
        await this.scanTranscripts();
        this.emit('change');
    }
    restore(raw) {
        if (typeof raw.sessionId !== 'string')
            return;
        const record = {
            ...this.getOrCreate(raw.sessionId, Date.now()),
            ...raw,
            resumeStatus: null, // an in-flight resume never survives a restart
        };
        if (record.pid !== null) {
            const ticks = readStartTicks(record.pid);
            const samePid = ticks !== null && isClaudePid(record.pid) && (record.pidStartTicks === null || ticks === record.pidStartTicks);
            if (!samePid) {
                record.pid = null;
                record.tty = null;
                record.pidStartTicks = null;
                if (record.state !== 'exited') {
                    record.state = 'exited';
                    record.stateSource = 'restore:stale_pid';
                    record.stateSince = Date.now();
                    record.endedAt = record.endedAt ?? Date.now();
                    record.endReason = record.endReason ?? 'process_died';
                }
            }
            else {
                record.stateSource = `${record.stateSource}+restored`;
            }
        }
        this.records.set(record.sessionId, record);
    }
    scheduleSave() {
        if (!this.statePath || this.saveTimer)
            return;
        this.saveTimer = setTimeout(() => {
            this.saveTimer = null;
            this.saveNow();
        }, 1500);
        this.saveTimer.unref();
    }
    /** Atomic synchronous save — also called from the shutdown path. */
    saveNow() {
        if (!this.statePath)
            return;
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }
        try {
            mkdirSync(dirname(this.statePath), { recursive: true });
            const tmp = this.statePath + '.tmp';
            writeFileSync(tmp, JSON.stringify({ version: 1, savedAt: new Date().toISOString(), sessions: [...this.records.values()] }));
            renameSync(tmp, this.statePath);
        }
        catch (err) {
            console.error('[registry] save failed:', err);
        }
    }
    ingest(event) {
        if (!event.session_id || typeof event.session_id !== 'string')
            return;
        const now = Date.now();
        const record = this.getOrCreate(event.session_id, now);
        // Defensive strip: even if a forwarder sends content fields, drop them.
        const raw = event;
        for (const key of Object.keys(raw)) {
            if (CONTENT_FIELDS.has(key))
                delete raw[key];
        }
        if (event.transcript_path)
            record.transcriptPath = event.transcript_path;
        if (event.cwd) {
            if (!record.launchCwd) {
                record.launchCwd = event.cwd;
                record.project = basename(event.cwd);
            }
            record.currentCwd = event.cwd;
        }
        if (event.session_title)
            record.sessionTitle = event.session_title;
        record.lastActivityAt = now;
        this.bindPid(record, event.ancestors);
        switch (event.hook_event_name) {
            case 'SessionStart':
                // Fires at startup/resume/clear — Claude is at its prompt awaiting input.
                this.setState(record, 'idle', `SessionStart:${event.source ?? '?'}`, now);
                record.endedAt = null;
                record.endReason = null;
                if (record.resumeStatus === 'spawning') {
                    // A controller-initiated resume just rebound this session to a new PID.
                    record.resumeStatus = null;
                    this.emit('resumed', { sessionId: record.sessionId, pid: record.pid });
                }
                break;
            case 'UserPromptSubmit':
                this.setState(record, 'working', 'UserPromptSubmit', now);
                break;
            case 'Stop':
                this.setState(record, 'idle', 'Stop', now);
                break;
            case 'SessionEnd':
                this.setState(record, 'exited', `SessionEnd:${event.reason ?? 'other'}`, now);
                record.endedAt = now;
                record.endReason = event.reason ?? 'other';
                record.pid = null;
                record.tty = null;
                record.pidStartTicks = null;
                break;
            case 'Notification':
                if (event.notification_type === 'permission_prompt') {
                    this.setState(record, 'waiting_permission', 'Notification:permission_prompt', now);
                }
                else if (event.notification_type === 'idle_prompt') {
                    this.setState(record, 'idle', 'Notification:idle_prompt', now);
                }
                // other notification types only refresh lastActivityAt
                break;
            default:
                break; // unknown event: activity + binding only
        }
        this.emit('change');
    }
    getRecord(sessionId) {
        return this.records.get(sessionId);
    }
    markResumeSpawning(sessionId) {
        const record = this.records.get(sessionId);
        if (!record)
            return;
        record.resumeStatus = 'spawning';
        this.emit('change');
    }
    markResumeFailed(sessionId) {
        const record = this.records.get(sessionId);
        if (!record || record.resumeStatus !== 'spawning')
            return;
        record.resumeStatus = 'failed';
        this.emit('change');
    }
    /** Called by the server when an AskUserQuestion is forwarded or resolved. */
    noteQuestion(sessionId, phase) {
        if (!sessionId)
            return;
        const now = Date.now();
        const record = this.getOrCreate(sessionId, now);
        record.lastActivityAt = now;
        if (phase === 'pending' || phase === 'expired') {
            // expired = the dialog fell through to the terminal — still waiting there.
            this.setState(record, 'waiting_question', `question:${phase}`, now);
        }
        else {
            this.setState(record, 'working', `question:${phase}`, now);
        }
        this.emit('change');
    }
    /** Called by the server when a permission request is created or resolved. */
    notePermission(sessionId, phase) {
        if (!sessionId)
            return;
        const now = Date.now();
        const record = this.getOrCreate(sessionId, now);
        record.lastActivityAt = now;
        if (phase === 'pending' || phase === 'expired') {
            // expired = the prompt fell through to the terminal — still waiting there.
            this.setState(record, 'waiting_permission', `permission:${phase}`, now);
        }
        else {
            // approved/denied → the turn continues.
            this.setState(record, 'working', `permission:${phase}`, now);
        }
        this.emit('change');
    }
    /**
     * Backstop from the /proc watcher: a bound PID that vanished means the
     * process died without a SessionEnd (crash, SIGKILL, closed terminal).
     * Also enriches source classification for bound PIDs.
     */
    updateProcesses(processes) {
        const livePids = new Set(processes.map((p) => p.pid));
        let changed = false;
        for (const record of this.records.values()) {
            if (record.pid === null)
                continue;
            if (!livePids.has(record.pid)) {
                // Double-check directly — the snapshot could momentarily lag.
                if (!existsSync(`/proc/${record.pid}`)) {
                    const now = Date.now();
                    this.setState(record, 'exited', 'process_watcher', now);
                    record.endedAt = now;
                    record.endReason = record.endReason ?? 'process_died';
                    record.pid = null;
                    record.tty = null;
                    record.pidStartTicks = null;
                    changed = true;
                }
            }
            else {
                const proc = processes.find((p) => p.pid === record.pid);
                if (proc && record.source === 'unknown') {
                    record.source = proc.source;
                    changed = true;
                }
            }
        }
        // Reconcile: an "exited" record whose id appears in a live `--resume` argv
        // was resumed outside CCC (e.g. while the server was down) — bind it so the
        // dashboard tells the truth and the fork guard sees a live PID.
        for (const record of this.records.values()) {
            if (record.pid !== null || record.state !== 'exited')
                continue;
            const proc = processes.find((p) => !p.isChild && p.command.includes('--resume') && p.command.includes(record.sessionId));
            if (proc) {
                record.pid = proc.pid;
                record.pidStartTicks = readStartTicks(proc.pid);
                record.tty = readTty(proc.pid);
                record.source = proc.source;
                this.setState(record, 'unknown', 'reconciled:argv', Date.now());
                changed = true;
            }
        }
        if (changed)
            this.emit('change');
    }
    /** Metadata-only sweep of ~/.claude/projects for recent historical sessions. */
    async scanTranscripts() {
        const now = Date.now();
        if (now - this.lastScanAt < 60_000)
            return;
        this.lastScanAt = now;
        let candidates = [];
        try {
            for (const dir of await readdir(PROJECTS_DIR)) {
                const dirPath = join(PROJECTS_DIR, dir);
                let files;
                try {
                    files = await readdir(dirPath);
                }
                catch {
                    continue;
                }
                for (const file of files) {
                    if (!file.endsWith('.jsonl'))
                        continue;
                    const path = join(dirPath, file);
                    try {
                        const s = await stat(path);
                        if (now - s.mtimeMs > SCAN_MAX_AGE_MS)
                            continue;
                        candidates.push({ path, sessionId: file.slice(0, -6), mtime: s.mtimeMs });
                    }
                    catch {
                        // vanished mid-scan
                    }
                }
            }
        }
        catch {
            return;
        }
        candidates = candidates.sort((a, b) => b.mtime - a.mtime).slice(0, SCAN_MAX_SESSIONS);
        let changed = false;
        for (const c of candidates) {
            if (this.records.has(c.sessionId))
                continue;
            const meta = await readTranscriptMeta(c.path);
            const record = this.getOrCreate(c.sessionId, c.mtime);
            record.transcriptPath = c.path;
            record.lastActivityAt = c.mtime;
            if (meta.cwd) {
                record.launchCwd = meta.cwd;
                record.project = basename(meta.cwd);
            }
            record.stateSource = 'transcript_scan';
            changed = true;
        }
        if (changed)
            this.emit('change');
    }
    list() {
        const all = [...this.records.values()];
        for (const r of all) {
            r.resumable =
                r.state === 'exited' && !!r.transcriptPath && existsSync(r.transcriptPath);
        }
        const rank = (r) => (r.pid !== null ? 0 : r.state === 'exited' ? 1 : 2);
        return all.sort((a, b) => rank(a) - rank(b) || b.lastActivityAt - a.lastActivityAt);
    }
    getOrCreate(sessionId, now) {
        let record = this.records.get(sessionId);
        if (!record) {
            record = {
                sessionId,
                pid: null,
                transcriptPath: null,
                launchCwd: null,
                currentCwd: null,
                project: null,
                tty: null,
                source: 'unknown',
                state: 'unknown',
                stateSince: now,
                stateSource: 'created',
                lastActivityAt: now,
                firstSeenAt: now,
                endedAt: null,
                endReason: null,
                sessionTitle: null,
                resumable: false,
                resumeStatus: null,
                pidStartTicks: null,
            };
            this.records.set(sessionId, record);
            this.trim();
        }
        return record;
    }
    setState(record, state, source, now) {
        if (record.state !== state)
            record.stateSince = now;
        record.state = state;
        record.stateSource = source;
    }
    /**
     * The forwarder runs as a child of the Claude session process; its ancestor
     * chain therefore contains the session's PID. Rebinding on every event keeps
     * the mapping fresh across resumes (new PID, same session_id).
     */
    bindPid(record, ancestors) {
        if (!Array.isArray(ancestors))
            return;
        for (const a of ancestors.slice(0, 8)) {
            if (typeof a?.pid !== 'number' || !isClaudeExe(a.exe ?? null))
                continue;
            if (record.pid !== a.pid) {
                record.pid = a.pid;
                record.pidStartTicks = readStartTicks(a.pid);
                record.tty = readTty(a.pid);
                record.source = isVscodeExe(a.exe) ? 'vscode' : 'terminal';
            }
            return;
        }
    }
    trim() {
        if (this.records.size <= MAX_RECORDS)
            return;
        const removable = [...this.records.values()]
            .filter((r) => r.pid === null)
            .sort((a, b) => a.lastActivityAt - b.lastActivityAt);
        while (this.records.size > MAX_RECORDS && removable.length > 0) {
            this.records.delete(removable.shift().sessionId);
        }
    }
}
//# sourceMappingURL=registry.js.map
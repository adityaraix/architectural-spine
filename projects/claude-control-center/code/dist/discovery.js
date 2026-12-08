import { readFile, readdir, readlink, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { homedir } from 'node:os';
/**
 * utime/stime/starttime in /proc/<pid>/stat are exported by the kernel in
 * USER_HZ units, which is fixed at 100 on Linux regardless of CONFIG_HZ.
 */
const CLK_TCK = 100;
/** CPU% (of one core) above which a session is considered actively working. */
const ACTIVE_CPU_THRESHOLD = 3;
const HOME = homedir();
const OWN_UID = process.getuid?.() ?? -1;
/** Shells are never Claude, even when "claude" appears inside a -c string. */
const SHELL_NAMES = new Set(['sh', 'bash', 'dash', 'zsh', 'fish', 'ksh']);
const JS_RUNTIMES = new Set(['node', 'bun', 'deno']);
/** Boot time (epoch seconds) from /proc/stat, needed to compute process start times. */
const BOOT_TIME = (() => {
    const m = readFileSync('/proc/stat', 'utf8').match(/^btime (\d+)$/m);
    return m ? Number(m[1]) : Math.floor(Date.now() / 1000);
})();
const STATE_NAMES = {
    R: 'running',
    S: 'sleeping',
    D: 'disk wait',
    Z: 'zombie',
    T: 'stopped',
    t: 'traced',
    I: 'idle',
    X: 'dead',
};
/**
 * Decide whether a process is a Claude Code process.
 *
 * Deliberately conservative: matches only on the executable path / argv0-argv1,
 * never on substrings elsewhere in the command line or on the working directory
 * (a project directory named "claude-something" must not match, and neither must
 * shell children of Claude whose -c string mentions "claude").
 */
function isClaudeProcess(argv, exe) {
    const arg0 = basename(argv[0] ?? '');
    if (SHELL_NAMES.has(arg0))
        return false;
    // Known install locations, matched on the resolved executable.
    if (exe) {
        if (exe.includes('/node_modules/@anthropic-ai/claude-code/'))
            return true;
        if (/\/extensions\/anthropic\.claude-code-[^/]+\//.test(exe))
            return true;
        const exeBase = basename(exe);
        if (exeBase === 'claude' || exeBase === 'claude.exe')
            return true;
    }
    // argv0 rewritten to "claude" (how the CLI presents itself).
    if (arg0 === 'claude' || arg0 === 'claude.exe')
        return true;
    // Script-based launches: node/bun running the claude entrypoint.
    if (JS_RUNTIMES.has(arg0)) {
        const arg1 = argv[1] ?? '';
        if (basename(arg1) === 'claude')
            return true;
        if (arg1.includes('/node_modules/@anthropic-ai/claude-code/'))
            return true;
    }
    return false;
}
function detectSource(exe, argv) {
    const haystack = `${exe ?? ''} ${argv[0] ?? ''}`;
    return /\/extensions\/anthropic\.claude-code-/.test(haystack) ? 'vscode' : 'terminal';
}
/** Cache of package.json version lookups, keyed by package directory. */
const versionCache = new Map();
async function resolveVersion(exe, argv) {
    const candidates = [exe, argv[0], argv[1]].filter((c) => !!c);
    for (const path of candidates) {
        // VS Code extension bundles encode the version in the directory name.
        const ext = path.match(/anthropic\.claude-code-(\d+\.\d+\.\d+[^/]*?)-[a-z0-9-]+\//)
            ?? path.match(/anthropic\.claude-code-(\d+\.\d+\.\d+[^/]*)\//);
        if (ext)
            return ext[1] ?? null;
        // Native installer keeps binaries under .../versions/<version>/.
        const ver = path.match(/\/versions\/(\d+\.\d+\.\d+[^/]*)\//);
        if (ver)
            return ver[1] ?? null;
        // npm/NVM install: read the package.json next to the entrypoint.
        const idx = path.indexOf('/node_modules/@anthropic-ai/claude-code/');
        if (idx !== -1) {
            const pkgDir = path.slice(0, idx) + '/node_modules/@anthropic-ai/claude-code';
            if (!versionCache.has(pkgDir)) {
                try {
                    const pkg = JSON.parse(await readFile(`${pkgDir}/package.json`, 'utf8'));
                    versionCache.set(pkgDir, typeof pkg.version === 'string' ? pkg.version : null);
                }
                catch {
                    versionCache.set(pkgDir, null);
                }
            }
            const cached = versionCache.get(pkgDir);
            if (cached)
                return cached;
        }
    }
    return null;
}
/**
 * Scans /proc for Claude Code processes owned by the current user.
 * Keeps per-PID CPU samples between polls to derive activity.
 */
export class ClaudeDiscovery {
    cpuSamples = new Map();
    async scan() {
        const now = Date.now();
        const processes = [];
        let entries;
        try {
            entries = await readdir('/proc');
        }
        catch {
            entries = [];
        }
        const results = await Promise.all(entries
            .filter((name) => /^\d+$/.test(name))
            .map((name) => this.inspect(Number(name), now)));
        for (const proc of results) {
            if (proc)
                processes.push(proc);
        }
        // Mark processes whose parent is itself a detected Claude process; those
        // are helpers/subagents, not independent sessions.
        const pids = new Set(processes.map((p) => p.pid));
        for (const proc of processes) {
            proc.isChild = pids.has(proc.ppid);
        }
        // Drop CPU samples of processes that disappeared.
        for (const pid of this.cpuSamples.keys()) {
            if (!pids.has(pid))
                this.cpuSamples.delete(pid);
        }
        const sessions = processes.filter((p) => !p.isChild);
        const snapshot = {
            generatedAt: now,
            summary: {
                total: sessions.length,
                active: sessions.filter((p) => p.activity === 'active').length,
                idle: sessions.filter((p) => p.activity === 'idle').length,
                unknown: sessions.filter((p) => p.activity === 'unknown').length,
            },
            processes: processes.sort((a, b) => a.startedAt - b.startedAt),
        };
        return snapshot;
    }
    /**
     * Inspect a single PID. Returns null for non-Claude processes, other users'
     * processes, our own process, and processes that vanish mid-inspection
     * (every read below can throw ENOENT/ESRCH at any moment — that is normal).
     */
    async inspect(pid, now) {
        if (pid === process.pid)
            return null;
        try {
            const procDir = `/proc/${pid}`;
            const dirStat = await stat(procDir);
            if (dirStat.uid !== OWN_UID)
                return null;
            const cmdline = await readFile(`${procDir}/cmdline`, 'utf8');
            const argv = cmdline.split('\0').filter((a) => a.length > 0);
            if (argv.length === 0)
                return null; // kernel threads etc.
            const exe = await readlink(`${procDir}/exe`).catch(() => null);
            if (!isClaudeProcess(argv, exe))
                return null;
            // /proc/<pid>/stat: the comm field (2) is in parentheses and may contain
            // spaces, so split only after the last ')'.
            const statContent = await readFile(`${procDir}/stat`, 'utf8');
            const rest = statContent.slice(statContent.lastIndexOf(')') + 2).split(' ');
            const stateCode = rest[0] ?? '?';
            const ppid = Number(rest[1] ?? 0);
            const utime = Number(rest[11] ?? 0);
            const stime = Number(rest[12] ?? 0);
            const starttimeTicks = Number(rest[19] ?? 0);
            const startedAt = (BOOT_TIME + starttimeTicks / CLK_TCK) * 1000;
            const cpuSeconds = (utime + stime) / CLK_TCK;
            const { activity, cpuPercent } = this.computeActivity(pid, stateCode, cpuSeconds, startedAt, now);
            const cwdRaw = await readlink(`${procDir}/cwd`).catch(() => null);
            const cwd = cwdRaw?.replace(/ \(deleted\)$/, '') ?? null;
            const memoryMb = await readFile(`${procDir}/status`, 'utf8')
                .then((s) => {
                const m = s.match(/^VmRSS:\s+(\d+)\s+kB/m);
                return m ? Math.round(Number(m[1]) / 1024) : null;
            })
                .catch(() => null);
            return {
                pid,
                ppid,
                command: argv.join(' '),
                argv,
                exe,
                cwd,
                cwdDisplay: cwd ? (cwd.startsWith(HOME) ? '~' + cwd.slice(HOME.length) : cwd) : null,
                projectName: cwd ? basename(cwd) || cwd : null,
                startedAt,
                stateCode,
                state: STATE_NAMES[stateCode] ?? stateCode,
                activity,
                cpuPercent,
                memoryMb,
                version: await resolveVersion(exe, argv),
                source: detectSource(exe, argv),
                isChild: false, // finalized in scan()
            };
        }
        catch {
            // Process disappeared while we were reading it.
            return null;
        }
    }
    computeActivity(pid, stateCode, cpuSeconds, startedAt, now) {
        const prev = this.cpuSamples.get(pid);
        this.cpuSamples.set(pid, { cpuSeconds, sampledAt: now, startedAt });
        // PID reuse: same PID but a different start time is a different process.
        if (!prev || prev.startedAt !== startedAt || prev.sampledAt >= now) {
            return { activity: 'unknown', cpuPercent: 0 };
        }
        const elapsed = (now - prev.sampledAt) / 1000;
        const cpuPercent = Math.max(0, ((cpuSeconds - prev.cpuSeconds) / elapsed) * 100);
        const active = cpuPercent >= ACTIVE_CPU_THRESHOLD || stateCode === 'R' || stateCode === 'D';
        return {
            activity: active ? 'active' : 'idle',
            cpuPercent: Math.round(cpuPercent * 10) / 10,
        };
    }
}
//# sourceMappingURL=discovery.js.map
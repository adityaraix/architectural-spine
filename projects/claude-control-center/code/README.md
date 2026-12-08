# Claude Control Center

A local, read-only web dashboard for monitoring Claude Code sessions running on this machine. Phase 1 observes only — it never sends input to, signals, or modifies any Claude process.

![Phase](https://img.shields.io/badge/phase-1%20monitor-orange) Zero runtime dependencies — plain Node.js `http` + Server-Sent Events.

## Install as a background service (normal users)

Install once; it runs as a **systemd `--user` service** (no root) that starts at login/boot.

```bash
npm install -g ./claude-control-center-<version>.tgz   # or `npm pack` then install the tarball
ccc install          # registers + starts the user service, prints the phone pairing URL
```

That's it — no terminal stays open, no `cd` into a repo, no manual `node`. Manage it with:

| Command | Purpose |
| --- | --- |
| `ccc install [--hooks\|--no-hooks]` | Install & start the service (`--hooks` also registers Claude hooks, backed up) |
| `ccc start` / `stop` / `restart` | Control the service |
| `ccc status` | Service status |
| `ccc logs [-f]` | View / follow logs (`journalctl --user`) |
| `ccc pair` | Print the phone pairing URL |
| `ccc doctor` | Check node / Claude / data / service / hooks |
| `ccc hooks install \| remove` | Register/unregister Claude hooks (settings.json backed up) |
| `ccc uninstall [--hooks] [--purge]` | Remove the service (`--purge` also deletes user data) |

- **App code** lives in the global npm prefix; **user data** (auth secret, registry, logs) lives in `~/.local/share/claude-control-center` (override with `CCC_DATA_DIR`). Upgrading via an old in-repo `./data` migrates automatically (non-destructive; pairing preserved).
- **Claude Code** is auto-detected on `PATH`; controller-owned sessions work regardless (the Agent SDK bundles its own binary). Resume needs `claude` on `PATH` or `CCC_CLAUDE_BIN`.
- **Update:** `npm install -g <newer tarball>` then `ccc restart`. **Auto-start after reboot:** `ccc install` enables linger.

## Development

```bash
npm install        # dev dependencies (typescript, tsx, @types/node)
npm run dev        # watch/auto-reload; uses ./data and port 8600 (stop the service first: `ccc stop`)
# or
npm run build && npm start   # run the compiled build directly
```

Then open **http://127.0.0.1:8600** (or `http://<tailscale-ip>:8600` from a tailnet device).

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run from TypeScript sources with watch/auto-restart (`tsx`) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled build |
| `npm run typecheck` | Type-check without emitting |

Environment variables: `PORT` (default `8600`), `HOST` (overrides bind addresses — see Security).

## What it shows

For every Claude Code process owned by the current user: PID, full command line, working directory (resolved live from `/proc/<pid>/cwd` — sessions can live anywhere on the filesystem), project name (basename of the cwd), start time, uptime, kernel state, CPU%, memory (RSS), Claude Code version where detectable, and whether it was launched from a terminal or by the VS Code extension. Helper processes whose parent is itself a Claude process are shown nested under their parent and excluded from session counts.

The page live-updates every 2 seconds over Server-Sent Events; no manual refresh needed. Sessions appearing or disappearing while the page is open are handled automatically.

## How process discovery works

The server polls `/proc` every 2 seconds (no `sudo`, no shelling out, current user's processes only — enforced by comparing the UID owning `/proc/<pid>` with the server's own UID):

- `/proc/<pid>/cmdline` → argv
- `/proc/<pid>/exe` → resolved executable path
- `/proc/<pid>/cwd` → actual working directory
- `/proc/<pid>/stat` → state, ppid, CPU time, start time (via boot time from `/proc/stat`)
- `/proc/<pid>/status` → RSS memory

A process is classified as Claude Code only when one of these **conservative** signals matches (`src/discovery.ts`):

1. Executable path contains `/node_modules/@anthropic-ai/claude-code/` (npm/NVM installs)
2. Executable path matches the VS Code extension bundle (`extensions/anthropic.claude-code-*/`)
3. Executable basename is exactly `claude` or `claude.exe` (native installs)
4. argv0 is `claude`, or a JS runtime (`node`/`bun`) running a `claude` / `@anthropic-ai/claude-code` entrypoint

Substring matches elsewhere are deliberately **not** used: a shell whose `-c` string mentions "claude", or a project directory named `claude-something`, will not be misdetected. Shell processes are excluded outright, as is the dashboard's own process.

**Activity heuristic:** a session is "active" when it used ≥3% CPU over the last poll interval or is in kernel state `R`/`D`, otherwise "idle" (typically: waiting for user input). This is a heuristic — a session blocked on a permission prompt looks the same as one waiting at an empty prompt.

**Version detection:** read from the package's `package.json` (npm installs) or parsed from the versioned path (VS Code extension / native installer). No Claude configuration or conversation files are read, ever.

## Authentication

The dashboard uses a **trust-loopback, cookie-gate-Tailscale** model (`src/auth.ts`):

- **Loopback** (`127.0.0.1`/`::1`) is fully trusted — the local desktop browser and the Claude hook forwarders work with no credential. Trust is decided by the real socket address, never a client header.
- **Non-loopback** (Tailscale) requires a paired cookie. `/api/hook/*` and `/api/test/*` are **loopback-only** and rejected (403) from Tailscale.
- **Secret:** a 32-byte random hex string at `data/dashboard-secret` (mode 0600, created if missing, preserved across restarts, never in settings.json or logs). It is simultaneously the pairing token and the cookie value, so no session store is needed.
- **Pairing:** the server prints `http://<tailscale-ip>:8600/pair#<token>` to its console once at startup. The token rides the URL **fragment** (never sent to the server); `/pair` reads it in JS, POSTs it to `/api/auth`, which sets an `httpOnly; SameSite=Strict` cookie and the page scrubs the token from the address bar. The cookie survives restarts because the secret does.
- **SSE:** `/api/events` authenticates via the same cookie (`EventSource` sends it automatically) — reconnect and the monotonic-seq sync are unchanged.
- **CSRF:** state-changing POSTs (`decide`, `answer`, `resume`, `auth/rotate`) require the request `Origin` host to match `Host`, on top of `SameSite=Strict`.
- **Revocation:** `POST /api/auth/rotate` (authenticated) mints a new secret, invalidating every existing cookie; the console reprints the new pairing URL. A normal restart keeps the login.

## Security

- **Bind addresses:** by default the server listens on `127.0.0.1` **and** the Tailscale interface IP (detected as an interface named `tailscale*` or an IPv4 in the CGNAT range `100.64.0.0/10`) — nothing else. It is not reachable from your LAN or the public internet.
- **Tailscale access model:** the dashboard itself has **no authentication**. Access control is delegated to Tailscale: only devices in your tailnet can reach the Tailscale IP, and traffic is end-to-end encrypted by WireGuard. If you share your tailnet with others, anyone in it can view the dashboard (it exposes process command lines and directory paths — no credentials or conversation contents).
- `HOST=0.0.0.0 npm start` would listen on all interfaces; the server warns loudly if you do this. Don't, unless you add authentication in front of it.
- The server is read-only: `GET`/`HEAD` only, static assets served from a hardcoded allowlist (no path traversal surface), no shell execution, no writes anywhere.
- If Tailscale comes up *after* the server starts, restart the server to pick up the interface.

## Layout

```
src/
  server.ts      HTTP server, SSE stream, static assets
  discovery.ts   /proc scanning, Claude process classification, activity heuristic
  net.ts         bind-address selection (loopback + Tailscale)
  types.ts       shared types
public/          dashboard (vanilla HTML/CSS/JS, no build step)
```

## Run at boot (optional)

A systemd **user** service (no root):

```ini
# ~/.config/systemd/user/claude-control-center.service
[Unit]
Description=Claude Control Center

[Service]
ExecStart=%h/.nvm/versions/node/v24.14.1/bin/node %h/Signity/Internal/claude-control-center/dist/server.js
Restart=on-failure

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now claude-control-center
```

## Phase 2 — permission requests

The dashboard can display Claude Code permission requests and record explicit ALLOW/DENY decisions. **Nothing executes because an event arrives** — every request starts `pending`, and an undecided request `expires`, which always means "no opinion": the Claude session shows its normal interactive prompt as if the dashboard did not exist.

### The mechanism (investigated on the installed versions)

Claude Code's officially supported interception point is the **`PermissionRequest` hook** (present in both 2.1.183 and 2.1.232). It fires exactly when a permission prompt is about to be shown; the hook gets JSON on stdin (`session_id`, `cwd`, `tool_name`, `tool_input`, `tool_use_id`, …) and may answer with a `decision` object (note: this differs from PreToolUse's `permissionDecision` field, which is ignored on this event):

```json
{"hookSpecificOutput": {"hookEventName": "PermissionRequest",
                        "decision": {"behavior": "allow"}}}

{"hookSpecificOutput": {"hookEventName": "PermissionRequest",
                        "decision": {"behavior": "deny", "message": "..."}}}
```

Empty output → the normal prompt appears. Exit codes are ignored for this event. Hook mechanisms differ by launch mode:

| Launch mode | Permission prompt path | Can this dashboard answer it? |
| --- | --- | --- |
| Terminal (`claude`, `claude --resume`) | Interactive TUI prompt; `PermissionRequest` hook can pre-empt it | **Yes**, once the forwarder hook is enabled (opt-in below) |
| VS Code extension | Private stream-json control channel (`--permission-prompt-tool stdio`, `can_use_tool` control requests answered by the VS Code UI) | No — owned by VS Code; also runs `--permission-mode auto`. Hooks from user settings still apply where configured |
| Headless (`claude -p`) | `--permission-prompt-tool` MCP tool / Agent SDK `canUseTool` | Only if the controller launches the session itself (possible Phase 3) |

There is **no supported external interface** (HTTP/IPC/signal) to answer the prompt of an already-running session; the hook runs inside the session, which is why enabling it is your explicit opt-in and only affects prompts, never sessions that never ask.

### What is implemented

- `PermissionManager` (`src/permissions.ts`): request lifecycle `pending → approved | denied | expired`, risk-flag heuristics (sudo, recursive delete, remote-script piping, secrets paths, force push, …), append-only audit log at `data/permission-audit.jsonl` recording timestamp, session, project, exact action, decision, and the deciding client's IP.
- Endpoints: `GET /api/permissions`; `POST /api/permissions/decide` `{id, decision}`; `POST /api/test/permission-request` (mock generator); `POST /api/hook/permission-request` (hook ingestion — long-polls your decision, answers in the official hook schema, `{}` on timeout).
- Dashboard: prominent ⚠ cards with ALLOW/DENY, risk chips, expiry countdown, TEST badge, decision history, phone vibration on new requests. The `+ test permission` footer button creates a mock request that is **never executed anywhere** — it is data only.

### Enabling remote approvals (opt-in, affects only NEW terminal sessions)

Not enabled by anything in this repo. To turn it on, add to `~/.claude/settings.json` yourself:

```json
{
  "hooks": {
    "PermissionRequest": [{
      "matcher": "*",
      "hooks": [{
        "type": "command",
        "command": "node /home/signity/Signity/Internal/claude-control-center/hooks/permission-forwarder.mjs",
        "timeout": 90
      }]
    }]
  }
}
```

While a prompt is pending, the session waits up to `CCC_WAIT_MS` (default 60 s) for a dashboard decision, then falls back to the normal terminal prompt. Decide in the terminal as usual whenever you prefer — the dashboard card simply expires.

## Tier 1 — session registry & lifecycle tracking

The registry (`src/registry.ts`) tracks Claude **sessions** (stable identity = `session_id` UUID = transcript filename) as distinct from **processes** (PID, a mutable attribute that changes after `claude --resume`). It is fed by:

1. **Lifecycle hooks** — `SessionStart`, `UserPromptSubmit`, `Stop`, `SessionEnd`, and `Notification` (`permission_prompt` / `idle_prompt` matchers) via `hooks/lifecycle-forwarder.mjs`. Fire-and-forget (≤2.5s, prints nothing, exits 0 always). The forwarder runs as a child of the session process, so it reports its `/proc` ancestor chain — this is how the registry binds `session_id → PID`, and the binding refreshes on every event, which is what makes resume (new PID, same session) work.
2. **Permission events** — the existing PermissionRequest flow marks sessions `waiting_permission`.
3. **The /proc watcher** — backstop for crashes/SIGKILL: a bound PID that vanishes marks the session `exited` even when no `SessionEnd` hook fired.
4. **A metadata-only transcript scan** — recent `~/.claude/projects/*/*.jsonl` files (mtime ≤ 7 days) surface historical sessions; only the first lines are parsed and only the `cwd` field is read — never message content. The forwarder likewise whitelists metadata fields and strips `prompt`, `last_assistant_message`, and other content before anything leaves the hook.

States: `working` (UserPromptSubmit), `waiting_permission` (permission event / notification), `idle` (Stop / idle_prompt / SessionStart), `exited` (SessionEnd with reason, or process death), `unknown`. `resumable` = exited with the transcript still on disk. Known limitation: a user interrupt (Esc) fires no official hook, so an interrupted session shows its last known state until the next event. Endpoints: `GET /api/registry`, `POST /api/hook/lifecycle-event` (ingest, 204), SSE event `registry`.

Note the `cwd` in hook events follows the session's *current* directory (sessions `cd` around) — the registry keeps `launchCwd` for the project identity and `currentCwd` separately.

### Lifecycle hook configuration

```json
"SessionStart":     [{ "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs", "timeout": 10 }] }],
"UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs", "timeout": 10 }] }],
"Stop":             [{ "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs", "timeout": 10 }] }],
"SessionEnd":       [{ "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs", "timeout": 10 }] }],
"Notification": [
  { "matcher": "permission_prompt", "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs permission_prompt", "timeout": 10 }] },
  { "matcher": "idle_prompt",       "hooks": [{ "type": "command", "command": "<node> <repo>/hooks/lifecycle-forwarder.mjs idle_prompt", "timeout": 10 }] }
]
```

## Tier 2A — remote AskUserQuestion answering

When a session reaches an `AskUserQuestion`, a **PreToolUse** hook (matcher `AskUserQuestion`) forwards the questions/options to the controller, which holds a decision window (default 120 s). Answering on the dashboard returns the official PreToolUse output — `permissionDecision: "allow"` + `updatedInput` echoing the original `questions` plus an `answers` object (`{questionText: label}`, multi-select comma-joined, custom "Other" text as-is) — so the tool runs with your answer and no terminal dialog appears. No answer in time → `{}` → the normal terminal dialog appears; **an answer is never invented**.

A **PostToolUse** hook (same matcher, fire-and-forget) reports when the question was consumed on any surface: it confirms delivery of phone answers and flips expired cards to *answered in terminal* (with the terminal's answers), so no stale actionable card ever remains. Identity is `(session_id, tool_use_id)` — never cwd. Every request has its own UUID; question text and answers are audited with the deciding surface.

Endpoints: `GET /api/questions`, `POST /api/questions/answer`, `POST /api/hook/question` (long-poll), `POST /api/hook/question-answered` (204), `POST /api/test/question` (mock). SSE event: `questions`. Registry state `waiting_question` tracks sessions blocked on a question.

### Registry persistence

Session metadata (identity, lifecycle state, timestamps, end reason, last-known PID — never conversation content) persists to `data/registry-state.json` (atomic writes, debounced + on shutdown) and is restored on startup. A persisted PID is never trusted: it must still exist, still be a Claude executable, and match the process start-ticks captured at bind time (PID-reuse defense) — otherwise the binding is dropped and live-state records become `exited/process_died`. Two downtime guards protect Resume: it is refused if any live process argv references the session id, or if the transcript changed after the witnessed end; the poll loop also re-binds exited records whose id appears in a live `--resume` argv.

## Tier 3A — explicit manual Resume

Ended sessions (state `exited` with a transcript on disk) show a **RESUME** button. Confirming spawns `gnome-terminal --working-directory=<launch dir> -- claude --resume <session_id>` — a genuine interactive session in a desktop terminal window that inherits every configured hook (permissions, questions, lifecycle) from `~/.claude/settings.json`. Success is proven by the resumed session's own `SessionStart` hook rebinding the **same session_id to the new PID** in the registry; no rebind within 30 s marks the attempt failed.

**Fork guard (strict):** resume is refused when the session id has a live PID binding, when its state isn't `exited` (scan-only `unknown` records are *not* resumable — a silent live process could own them; cwd is never treated as evidence), when a resume is already in flight, or when the transcript is gone. `POST /api/sessions/resume` accepts exactly `{sessionId}` (UUID, must exist in the registry); every spawn argument is a server-side constant or validated registry field — no commands, paths, or arguments from the client. Every attempt is audited (`kind: "resume"`, events `requested/refused/spawned/failed/rebound`). Nothing is ever resumed automatically.

## Roadmap

- **Phase 1 (done):** read-only monitoring.
- **Phase 2 (done):** permission events, ALLOW/DENY UI, audit log, PermissionRequest hook.
- **Tier 1 (done):** session registry, lifecycle states, resumable detection.
- **Tier 2A (done):** remote AskUserQuestion answering.
- **Tier 3A (this):** explicit manual Resume for ended sessions.
- **Next (not implemented):** controller-owned Agent SDK sessions, cross-session messaging bridge (needs Claude Code ≥2.1.224).

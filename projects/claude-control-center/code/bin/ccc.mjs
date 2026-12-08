#!/usr/bin/env node
// Claude Control Center — service/install CLI. Zero runtime dependencies.
// Manages CCC as a systemd --user background service (non-root).
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { homedir, networkInterfaces } from 'node:os';
import {
  existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync, readlinkSync,
} from 'node:fs';

const APP_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const SERVER_JS = join(APP_DIR, 'dist', 'server.js');
const HOOKS_DIR = join(APP_DIR, 'hooks');
const MANIFEST = join(HOOKS_DIR, 'hooks.manifest.json');
const SERVICE = 'claude-control-center';
const UNIT_DIR = join(homedir(), '.config', 'systemd', 'user');
const UNIT_PATH = join(UNIT_DIR, `${SERVICE}.service`);
const SETTINGS_PATH = join(homedir(), '.claude', 'settings.json');
const NODE = process.execPath;
const PORT = Number(process.env.PORT || 8600);
const DATA_DIR = process.env.CCC_DATA_DIR
  || join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'claude-control-center');
const SECRET_PATH = join(DATA_DIR, 'dashboard-secret');

const c = { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', x: '\x1b[0m' };
const ok = (m) => console.log(`${c.g}✓${c.x} ${m}`);
const warn = (m) => console.log(`${c.y}!${c.x} ${m}`);
const bad = (m) => console.log(`${c.r}✗${c.x} ${m}`);
const line = (m = '') => console.log(m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function sc(args, opts = {}) { return spawnSync('systemctl', ['--user', ...args], { encoding: 'utf8', ...opts }); }
function scRun(args) { return spawnSync('systemctl', ['--user', ...args], { stdio: 'inherit' }); }

function detectClaude() {
  if (process.env.CCC_CLAUDE_BIN && existsSync(process.env.CCC_CLAUDE_BIN)) return process.env.CCC_CLAUDE_BIN;
  const r = spawnSync('sh', ['-c', 'command -v claude'], { encoding: 'utf8' });
  const p = (r.stdout || '').trim();
  return p && existsSync(p) ? p : null;
}
function health() {
  const r = spawnSync('sh', ['-c', `curl -fsS -m2 http://127.0.0.1:${PORT}/api/health || true`], { encoding: 'utf8' });
  return (r.stdout || '').includes('"ok":true');
}
async function waitHealth(ms) { const t = Date.now(); while (Date.now() - t < ms) { if (health()) return true; await sleep(400); } return false; }
function isActive() { return sc(['is-active', SERVICE]).stdout.trim() === 'active'; }
function tailscaleIp() {
  for (const [name, infos] of Object.entries(networkInterfaces())) {
    for (const i of infos || []) {
      if (i.family !== 'IPv4' || i.internal) continue;
      const o = i.address.split('.').map(Number);
      if (name.startsWith('tailscale') || (o[0] === 100 && o[1] >= 64 && o[1] <= 127)) return i.address;
    }
  }
  return null;
}
/** Kill any bare `node .../dist/server.js` that is NOT managed by our systemd
 *  service (frees the port at install). Never touches the service's own process. */
function stopBareServer() {
  const r = spawnSync('pgrep', ['-f', 'dist/server.js'], { encoding: 'utf8' });
  const pids = (r.stdout || '').split('\n').map((s) => s.trim()).filter(Boolean).filter((p) => p !== String(process.pid));
  let killed = 0;
  for (const p of pids) {
    // Only real node processes — not shells whose command line matches the pattern.
    // (Node's /proc/comm is "MainThread", so check the exe, not comm.)
    let exe = '';
    try { exe = readlinkSync(`/proc/${p}/exe`); } catch {}
    if (!/\/node(js)?$/.test(exe)) continue;
    let cg = '';
    try { cg = readFileSync(`/proc/${p}/cgroup`, 'utf8'); } catch {}
    if (cg.includes(`${SERVICE}.service`)) continue; // managed by our service — leave it
    try { spawnSync('kill', [p]); killed += 1; } catch {}
  }
  return killed;
}

function unitContent() {
  return `[Unit]
Description=Claude Control Center (local Claude Code dashboard + controller)
Documentation=https://github.com/ (local install)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
ExecStart=${NODE} ${SERVER_JS}
Environment=NODE_ENV=production
Environment=CCC_DATA_DIR=${DATA_DIR}
Environment=PORT=${PORT}
Restart=on-failure
RestartSec=2
# Graceful stop: SIGTERM triggers CCC's clean shutdown (owned sessions closed, registry saved).
KillSignal=SIGTERM
TimeoutStopSec=10
SyslogIdentifier=${SERVICE}

[Install]
WantedBy=default.target
`;
}

function printPairing() {
  if (!existsSync(SECRET_PATH)) { warn('no pairing secret yet (start the service first)'); return; }
  const secret = readFileSync(SECRET_PATH, 'utf8').trim();
  line(`${c.b}Local:${c.x}  http://127.0.0.1:${PORT}/  (this machine, no pairing needed)`);
  const ts = tailscaleIp();
  if (ts) line(`${c.b}Phone:${c.x}  http://${ts}:${PORT}/pair#${secret}`);
  else warn('no Tailscale interface found — phone pairing needs Tailscale (or set HOST). See README.');
}

// ---------- hooks (opt-in, backed up) ----------
function loadSettings() { try { return JSON.parse(readFileSync(SETTINGS_PATH, 'utf8')); } catch { return {}; } }
function backupSettings() {
  if (!existsSync(SETTINGS_PATH)) return null;
  const dst = `${SETTINGS_PATH}.backup-ccc-${Date.now()}`;
  copyFileSync(SETTINGS_PATH, dst); return dst;
}
function hookCommand(e) {
  return `${NODE} ${join(HOOKS_DIR, e.forwarder)}${e.args.length ? ' ' + e.args.join(' ') : ''}`;
}
function isCccCommand(cmd, forwarders) { return typeof cmd === 'string' && forwarders.some((f) => cmd.includes(f)); }
function applyHooks(remove) {
  const man = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const s = loadSettings();
  s.hooks = s.hooks || {};
  // 1) strip every existing CCC hook (idempotent; also handles repoint/remove)
  for (const [event, groups] of Object.entries(s.hooks)) {
    if (!Array.isArray(groups)) continue;
    for (const g of groups) g.hooks = (g.hooks || []).filter((h) => !isCccCommand(h.command, man.forwarders));
    s.hooks[event] = groups.filter((g) => (g.hooks || []).length > 0);
    if (s.hooks[event].length === 0) delete s.hooks[event];
  }
  // 2) on install, add fresh entries pointing at THIS install
  if (!remove) {
    for (const e of man.entries) {
      const arr = (s.hooks[e.event] = s.hooks[e.event] || []);
      const hook = { type: 'command', command: hookCommand(e), timeout: e.timeout };
      // group by matcher (null matcher = a group with no matcher key)
      let group = arr.find((g) => (g.matcher ?? null) === (e.matcher ?? null));
      if (!group) { group = e.matcher == null ? { hooks: [] } : { matcher: e.matcher, hooks: [] }; arr.push(group); }
      group.hooks = group.hooks || [];
      group.hooks.push(hook);
    }
  }
  return s;
}
function hooksInstalled() {
  const man = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  const s = loadSettings();
  let installed = 0, foreign = 0;
  for (const groups of Object.values(s.hooks || {})) {
    for (const g of groups || []) for (const h of g.hooks || []) {
      if (!isCccCommand(h.command, man.forwarders)) continue;
      if (h.command.includes(HOOKS_DIR)) installed++; else foreign++;
    }
  }
  return { installed, foreign, total: man.entries.length };
}
function writeHooks(remove) {
  const backup = backupSettings();
  const s = applyHooks(remove);
  mkdirSync(dirname(SETTINGS_PATH), { recursive: true });
  writeFileSync(SETTINGS_PATH, JSON.stringify(s, null, 2) + '\n');
  return backup;
}

// ---------- commands ----------
function doctor() {
  line(`${c.b}Claude Control Center — doctor${c.x}`);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  (nodeMajor >= 20 ? ok : bad)(`node ${process.versions.node} (need ≥20)`);
  const cl = detectClaude();
  cl ? ok(`claude CLI: ${cl}`) : warn('claude CLI not found on PATH — Resume disabled; owned sessions still work (SDK-bundled). Set CCC_CLAUDE_BIN or install Claude Code.');
  (existsSync(SERVER_JS) ? ok : bad)(`server: ${SERVER_JS}`);
  ok(`data dir: ${DATA_DIR}${existsSync(SECRET_PATH) ? ' (paired secret present)' : ' (no secret yet)'}`);
  const unit = existsSync(UNIT_PATH);
  unit ? ok(`unit installed: ${UNIT_PATH}`) : warn('service not installed — run `ccc install`');
  if (unit) line(`  state: ${sc(['is-active', SERVICE]).stdout.trim()} / enabled=${sc(['is-enabled', SERVICE]).stdout.trim()}`);
  (health() ? ok : warn)(`http://127.0.0.1:${PORT}/api/health ${health() ? 'reachable' : 'not responding'}`);
  const h = hooksInstalled();
  line(`  hooks: ${h.installed}/${h.total} registered to this install${h.foreign ? `, ${h.foreign} pointing elsewhere` : ''}`);
}

async function install(args) {
  line(`${c.b}Installing Claude Control Center as a user service…${c.x}`);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 20) { bad(`node ${process.versions.node} is too old (need ≥20)`); process.exit(1); }
  if (!existsSync(SERVER_JS)) { bad(`built server not found at ${SERVER_JS}. Run \`npm run build\` in the app dir.`); process.exit(1); }
  const cl = detectClaude();
  cl ? ok(`Claude Code found: ${cl}`) : warn('Claude Code CLI not found — install it or set CCC_CLAUDE_BIN (owned sessions still work; Resume disabled).');

  mkdirSync(DATA_DIR, { recursive: true });
  // If a prior service instance is running, stop it cleanly first (so its
  // process leaves the cgroup) before clearing any unmanaged bare servers.
  if (existsSync(UNIT_PATH) && sc(['is-active', SERVICE]).stdout.trim() === 'active') {
    sc(['stop', SERVICE]);
    await sleep(700);
  }
  const killed = stopBareServer();
  if (killed) { ok(`stopped ${killed} unmanaged server process(es)`); await sleep(800); }

  mkdirSync(UNIT_DIR, { recursive: true });
  writeFileSync(UNIT_PATH, unitContent());
  ok(`wrote ${UNIT_PATH}`);
  sc(['daemon-reload']);
  // survive logout/reboot
  const linger = spawnSync('loginctl', ['enable-linger', process.env.USER || ''], { encoding: 'utf8' });
  if (linger.status === 0) ok('enabled linger (starts at boot, survives logout)');
  else warn('could not enable linger automatically (run: loginctl enable-linger $USER). Service still runs while logged in.');
  const en = sc(['enable', '--now', SERVICE]);
  if (en.status !== 0) { bad(`failed to enable service:\n${en.stderr || en.stdout}`); process.exit(1); }
  ok('service enabled and started');

  if (await waitHealth(10000)) ok(`healthy on http://127.0.0.1:${PORT}`);
  else { warn('service did not report healthy within 10s — check `ccc logs`'); }

  // hooks (opt-in)
  const wantHooks = args.includes('--hooks') ? true : args.includes('--no-hooks') ? false : null;
  const hst = hooksInstalled();
  if (wantHooks === true || (wantHooks === null && hst.installed < hst.total)) {
    if (wantHooks === null) {
      warn(`terminal-session forwarding hooks are ${hst.installed}/${hst.total} registered to this install.`);
      line('  Re-run with `ccc install --hooks` to register them (settings.json is backed up first),');
      line('  or `ccc hooks install` any time. Skipping for now (use --hooks to auto-apply).');
    } else {
      const backup = writeHooks(false);
      ok(`registered ${hst.total} hooks in ${SETTINGS_PATH}${backup ? ` (backup: ${backup})` : ''}`);
      line('  New terminal sessions pick these up automatically; existing ones on next start.');
    }
  } else if (hst.installed >= hst.total) {
    ok(`hooks already registered (${hst.installed}/${hst.total})`);
  }

  line('');
  line(`${c.b}Pairing${c.x}`);
  printPairing();
  line('');
  ok('Install complete. Manage with: ccc status | logs | restart | stop | uninstall');
}

async function uninstall(args) {
  line(`${c.b}Uninstalling Claude Control Center service…${c.x}`);
  sc(['disable', '--now', SERVICE]);
  if (existsSync(UNIT_PATH)) { rmSync(UNIT_PATH); ok(`removed ${UNIT_PATH}`); }
  sc(['daemon-reload']);
  sc(['reset-failed', SERVICE]);
  ok('service removed');
  if (args.includes('--hooks')) { const b = writeHooks(true); ok(`removed CCC hooks from settings.json${b ? ` (backup: ${b})` : ''}`); }
  else line(`  ${c.d}(Claude hooks left untouched — remove with \`ccc hooks remove\`)${c.x}`);
  if (args.includes('--purge')) { rmSync(DATA_DIR, { recursive: true, force: true }); ok(`purged data dir ${DATA_DIR}`); }
  else line(`  ${c.d}(User data kept at ${DATA_DIR} — delete with --purge)${c.x}`);
}

function hooks(args) {
  const sub = args[0];
  if (sub === 'install') { const b = writeHooks(false); ok(`registered CCC hooks in ${SETTINGS_PATH}${b ? ` (backup: ${b})` : ''}`); }
  else if (sub === 'remove') { const b = writeHooks(true); ok(`removed CCC hooks from ${SETTINGS_PATH}${b ? ` (backup: ${b})` : ''}`); }
  else { const h = hooksInstalled(); line(`hooks: ${h.installed}/${h.total} registered to this install${h.foreign ? `, ${h.foreign} elsewhere` : ''}`); line('usage: ccc hooks install | remove'); }
}

function status() {
  if (!existsSync(UNIT_PATH)) { warn('not installed — run `ccc install`'); return; }
  scRun(['status', '--no-pager', SERVICE]);
}

const HELP = `${c.b}ccc${c.x} — Claude Control Center service manager

  ccc install [--hooks|--no-hooks] [--purge]   install & start the background service
  ccc start | stop | restart                   control the service
  ccc status                                   show service status
  ccc logs [-f]                                show logs (‑f to follow)
  ccc pair                                      print the phone pairing URL
  ccc doctor                                   check node/claude/data/service/hooks
  ccc hooks install | remove                   register/unregister Claude hooks (backed up)
  ccc uninstall [--hooks] [--purge]            remove the service (‑‑purge also deletes data)

  App:  ${APP_DIR}
  Data: ${DATA_DIR}
`;

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  switch (cmd) {
    case 'install': await install(args); break;
    case 'uninstall': await uninstall(args); break;
    case 'start': scRun(['start', SERVICE]); ok('started'); break;
    case 'stop': scRun(['stop', SERVICE]); ok('stopped'); break;
    case 'restart': scRun(['restart', SERVICE]); ok('restarted'); break;
    case 'status': status(); break;
    case 'logs': spawnSync('journalctl', ['--user', '-u', SERVICE, ...(args.includes('-f') ? ['-f'] : ['-n', '80', '--no-pager'])], { stdio: 'inherit' }); break;
    case 'pair': printPairing(); break;
    case 'doctor': doctor(); break;
    case 'hooks': hooks(args); break;
    case 'health': process.exit(health() ? 0 : 1); break;
    case undefined: case '-h': case '--help': case 'help': line(HELP); break;
    default: bad(`unknown command: ${cmd}`); line(HELP); process.exit(1);
  }
}
main().catch((e) => { bad(String(e && e.stack || e)); process.exit(1); });

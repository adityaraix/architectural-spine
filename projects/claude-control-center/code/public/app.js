'use strict';

let snapshot = null;
let lastReceived = null;

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function fmtDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

function fmtClock(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function badge(activity) {
  const label = { active: 'active', idle: 'idle', unknown: '…' }[activity] || activity;
  return `<span class="badge badge-${esc(activity)}">${esc(label)}</span>`;
}

/* ---------- Tier 1: session registry ---------- */

let registry = [];

const LIFECYCLE = {
  working: { label: 'working', cls: 'lc-working' },
  waiting_permission: { label: 'needs permission', cls: 'lc-permission' },
  waiting_question: { label: 'asking a question', cls: 'lc-question' },
  idle: { label: 'idle at prompt', cls: 'lc-idle' },
  exited: { label: 'exited', cls: 'lc-exited' },
  unknown: { label: 'no signal yet', cls: 'lc-unknown' },
};

function lifecycleBadge(state) {
  const info = LIFECYCLE[state] || LIFECYCLE.unknown;
  return `<span class="lc-badge ${info.cls}">${esc(info.label)}</span>`;
}

function sessionForPid(pid) {
  return registry.find((s) => s.pid === pid) || null;
}

function sessionRow(rec) {
  if (!rec) return '';
  const parts = [
    `<span class="mono" title="${esc(rec.sessionId)}">${esc(rec.sessionId.slice(0, 8))}…</span>`,
    lifecycleBadge(rec.state),
  ];
  if (rec.tty) parts.push(esc(rec.tty));
  parts.push(`active ${fmtDuration(Date.now() - rec.lastActivityAt)} ago`);
  return `<div class="session-row">Session ${parts.join(' · ')}</div>`;
}

function resumeControl(s) {
  if (s.resumeStatus === 'spawning') return '<span class="lc-badge lc-working">resuming…</span>';
  const canResume = s.state === 'exited' && s.resumable && s.pid === null;
  if (!canResume) return '';
  const failed = s.resumeStatus === 'failed' ? '<span class="lc-badge lc-permission">resume failed</span> ' : '';
  return `${failed}<button class="btn-resume" data-sid="${esc(s.sessionId)}" data-project="${esc(s.project ?? '?')}">RESUME</button>`;
}

function renderRegistry() {
  const detached = registry.filter((s) => s.pid === null);
  $('registry-box').classList.toggle('hidden', detached.length === 0);
  $('registry-list').innerHTML = detached.slice(0, 20).map((s) => {
    const when = s.endedAt ?? s.lastActivityAt;
    return `<div class="hist-row">
      <span class="hist-status ${s.state === 'exited' ? 'gray' : 'unknown'}">${esc(s.state)}</span>
      <span class="hist-what" title="${esc(s.launchCwd ?? '')}">${esc(s.project ?? '?')} · ${esc(s.sessionId.slice(0, 8))}…${
        s.endReason ? ' · ' + esc(s.endReason) : ''
      }</span>
      <span class="resume-cell">${resumeControl(s)}</span>
      <span class="muted">${fmtClock(when)}</span>
    </div>`;
  }).join('');
}

$('registry-list').addEventListener('click', (e) => {
  const btn = e.target.closest('button.btn-resume');
  if (!btn) return;
  const ok = confirm(
    `Resume session ${btn.dataset.sid.slice(0, 8)}… in "${btn.dataset.project}"?\n\n` +
    'A terminal window will open on the Ubuntu desktop and the conversation will continue. ' +
    'This uses your Claude subscription.',
  );
  if (!ok) return;
  btn.disabled = true;
  fetch('/api/sessions/resume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: btn.dataset.sid }),
  }).then(async (res) => {
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert('Resume refused: ' + (err.error || res.status));
      btn.disabled = false;
    }
    // On 202 the SSE registry stream drives the UI (resuming… → live card).
  }).catch(() => {
    alert('Could not reach the controller.');
    btn.disabled = false;
  });
});

function card(proc, children) {
  const now = Date.now();
  const childRows = children.map((c) =>
    `<div class="child-row" title="${esc(c.command)}">└ ${c.pid} · ${esc(c.command)}</div>`
  ).join('');

  return `<div class="card card-tappable" role="button" tabindex="0" data-terminal="${proc.pid}"
    aria-label="Open details for ${esc(proc.projectName ?? 'terminal session')}">
    <div class="card-head">
      <span class="project">${esc(proc.projectName ?? 'unknown project')}${
        proc.source === 'vscode' ? '<span class="tag">VS CODE</span>' : ''
      }</span>
      ${badge(proc.activity)}
    </div>
    <div class="cwd" title="${esc(proc.cwd ?? '')}">${esc(proc.cwdDisplay ?? 'working directory unavailable')}</div>
    ${sessionRow(sessionForPid(proc.pid))}
    <div class="cmd" title="${esc(proc.command)}">${esc(proc.command)}</div>
    <div class="meta">
      <div>PID <b>${proc.pid}</b></div>
      <div>State <b>${esc(proc.state)}</b></div>
      <div>CPU <b>${proc.cpuPercent}%</b></div>
      <div>Memory <b>${proc.memoryMb != null ? proc.memoryMb + ' MB' : '–'}</b></div>
      <div>Uptime <b>${fmtDuration(now - proc.startedAt)}</b></div>
      <div>Started <b>${fmtClock(proc.startedAt)}</b></div>
      <div>Version <b>${esc(proc.version ?? 'unknown')}</b></div>
    </div>
    ${childRows ? `<div class="children">${childRows}</div>` : ''}
    <div class="card-open-hint">Tap for details ›</div>
  </div>`;
}

function render() {
  if (!snapshot) return;
  const { summary, processes } = snapshot;

  $('chip-total').textContent = `${summary.total} session${summary.total === 1 ? '' : 's'}`;
  $('chip-active').textContent = `${summary.active} active`;
  $('chip-idle').textContent = `${summary.idle} idle`;

  const sessions = processes.filter((p) => !p.isChild);
  const childrenOf = (pid) => processes.filter((p) => p.isChild && p.ppid === pid);

  // Active sessions first, then newest first.
  const order = { active: 0, unknown: 1, idle: 2 };
  sessions.sort((a, b) =>
    (order[a.activity] - order[b.activity]) || (b.startedAt - a.startedAt));

  $('sessions').innerHTML = sessions.map((p) => card(p, childrenOf(p.pid))).join('');
  $('empty').classList.toggle('hidden', sessions.length > 0);
}

function renderFooter() {
  if (lastReceived == null) return;
  const age = Date.now() - lastReceived;
  $('updated').textContent = `Updated ${age < 3000 ? 'just now' : fmtDuration(age) + ' ago'}`;
}

// Tap a discovered terminal-session card → open its (read-only) detail.
$('sessions').addEventListener('click', (e) => {
  const c = e.target.closest('.card[data-terminal]');
  if (c) openTerminalDetail(Number(c.dataset.terminal));
});
$('sessions').addEventListener('keydown', (e) => {
  const c = e.target.closest('.card[data-terminal]');
  if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openTerminalDetail(Number(c.dataset.terminal)); }
});

/* ---------- Phase 2: permission requests ---------- */

let perms = [];
let prevPendingCount = 0;

function permMeta(p) {
  const bits = [];
  if (p.pid) bits.push(`PID ${p.pid}`);
  if (p.sessionId) bits.push(`session ${p.sessionId.slice(0, 8)}…`);
  bits.push(new Date(p.createdAt).toLocaleTimeString());
  return bits.join(' · ');
}

function permCard(p) {
  const risks = p.riskFlags.map((f) => `<span class="risk-chip">⚠ ${esc(f)}</span>`).join('');
  return `<div class="perm-card${p.origin === 'test' ? ' perm-test' : ''}">
    <div class="perm-head">
      <span class="perm-title">⚠ PERMISSION REQUIRED</span>
      ${p.origin === 'test' ? '<span class="tag tag-test">TEST — never executed</span>' : ''}
    </div>
    <div class="perm-project">${esc(p.project ?? 'unknown project')}</div>
    <div class="perm-desc">Claude wants to: <b>${esc(p.description)}</b></div>
    <div class="cmd" title="${esc(p.action)}">${esc(p.action) || '<i>no action payload</i>'}</div>
    ${risks ? `<div class="risk-row">${risks}</div>` : ''}
    <div class="perm-meta muted">${esc(permMeta(p))}</div>
    <div class="perm-actions">
      <button class="btn-allow" data-id="${esc(p.id)}" data-decision="allow">ALLOW</button>
      <button class="btn-deny" data-id="${esc(p.id)}" data-decision="deny">DENY</button>
    </div>
  </div>`;
}

function historyRow(p) {
  const label = { resolved_terminal: 'resolved in terminal' }[p.status] || p.status;
  const cls = { approved: 'ok', denied: 'bad', expired: 'gray', resolved_terminal: 'gray' }[p.status] || 'gray';
  return `<div class="hist-row">
    <span class="hist-status ${cls}">${esc(label)}</span>
    <span class="hist-what" title="${esc(p.action)}">${esc(p.project ?? '?')} · ${esc(p.description)} · ${esc(p.action.slice(0, 80))}</span>
    <span class="muted">${p.decidedAt ? new Date(p.decidedAt).toLocaleTimeString() : ''}${p.origin === 'test' ? ' · test' : ''}</span>
  </div>`;
}

function renderPerms() {
  const pending = perms.filter((p) => p.status === 'pending');
  const done = perms.filter((p) => p.status !== 'pending');

  $('perm-area').classList.toggle('hidden', pending.length === 0);
  $('pending-perms').innerHTML = pending.map(permCard).join('');

  $('perm-history-box').classList.toggle('hidden', done.length === 0);
  $('perm-history').innerHTML = done.slice(0, 20).map(historyRow).join('');

  document.title = (pending.length ? `(${pending.length}⚠) ` : '') + 'Claude Control Center';
  if (pending.length > prevPendingCount && navigator.vibrate) navigator.vibrate([150, 80, 150]);
  prevPendingCount = pending.length;
}

async function decide(id, decision, button) {
  button.disabled = true;
  button.textContent = '…';
  try {
    const res = await fetch('/api/permissions/decide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, decision }),
    });
    if (!res.ok) {
      // Already resolved elsewhere (or expired) — pull the authoritative state
      // so the stale card visibly resolves instead of lingering.
      await refreshLists();
      const err = await res.json().catch(() => ({}));
      alert(err.error || 'Already resolved elsewhere.');
    }
    // On success the server pushes the updated list over SSE.
  } catch {
    alert('Could not reach the controller.');
    button.disabled = false;
    button.textContent = decision.toUpperCase();
  }
}

$('pending-perms').addEventListener('click', (e) => {
  const button = e.target.closest('button[data-id]');
  if (button) decide(button.dataset.id, button.dataset.decision, button);
});

$('test-perm').addEventListener('click', async () => {
  await fetch('/api/test/permission-request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }).catch(() => alert('Could not reach the controller.'));
});

/* ---------- Tier 2A: AskUserQuestion ---------- */

let questions = [];
let lastQuestionsJson = '';
// Selection state survives re-renders: id -> { sel: {qtext: Set<label>}, custom: {qtext: string} }
const questionUI = {};

function qState(id) {
  if (!questionUI[id]) questionUI[id] = { sel: {}, custom: {} };
  return questionUI[id];
}

function answersFor(req) {
  const ui = qState(req.id);
  const out = {};
  for (const q of req.questions) {
    const custom = (ui.custom[q.question] || '').trim();
    const picked = [...(ui.sel[q.question] || [])];
    if (custom) out[q.question] = custom;
    else if (picked.length) out[q.question] = picked.join(', ');
    else return null; // incomplete
  }
  return out;
}

function questionBlock(req, q) {
  const ui = qState(req.id);
  const selected = ui.sel[q.question] || new Set();
  const opts = q.options.map((o) => `
    <button class="q-opt${selected.has(o.label) ? ' q-opt-on' : ''}"
      data-req="${esc(req.id)}" data-q="${esc(q.question)}" data-label="${esc(o.label)}"
      ${o.description ? `title="${esc(o.description)}"` : ''}>${esc(o.label)}</button>`).join('');
  return `<div class="q-block">
    <div class="q-text">${q.header ? `<span class="q-header">${esc(q.header)}</span>` : ''}${esc(q.question)}${
      q.multiSelect ? ' <span class="muted">(multiple allowed)</span>' : ''
    }</div>
    <div class="q-opts">${opts}</div>
    <input class="q-custom" type="text" placeholder="Other — type your own answer"
      data-req="${esc(req.id)}" data-q="${esc(q.question)}" value="${esc(ui.custom[q.question] || '')}" />
  </div>`;
}

function questionCard(req) {
  if (req.status === 'pending') {
    const ready = answersFor(req) !== null;
    return `<div class="perm-card q-card${req.origin === 'test' ? ' perm-test' : ''}">
      <div class="perm-head">
        <span class="perm-title q-title-line">❓ QUESTION</span>
        ${req.origin === 'test' ? '<span class="tag tag-test">TEST — never delivered</span>' : ''}
      </div>
      <div class="perm-project">${esc(req.project ?? 'unknown project')}</div>
      ${req.questions.map((q) => questionBlock(req, q)).join('')}
      <div class="perm-meta muted">${req.sessionId ? `session ${esc(req.sessionId.slice(0, 8))}…` : ''}</div>
      <div class="perm-actions">
        <button class="btn-allow q-submit" data-req="${esc(req.id)}" ${ready ? '' : 'disabled'}>SEND ANSWER</button>
      </div>
    </div>`;
  }
  return ''; // non-pending shown in history
}

function questionHistoryRow(r) {
  const label = { answered_phone: 'answered (phone)', answered_terminal: 'answered (terminal)', expired: 'in terminal…' }[r.status] || r.status;
  const cls = r.status === 'expired' ? 'gray' : 'ok';
  const answerText = r.answers ? Object.values(r.answers).join(' · ') : '';
  return `<div class="hist-row">
    <span class="hist-status ${cls}">${esc(label)}${r.status === 'answered_phone' && r.delivered ? ' ✓' : ''}</span>
    <span class="hist-what" title="${esc(r.questions.map((q) => q.question).join(' | '))}">${esc(r.project ?? '?')} · ${esc(r.questions[0]?.question.slice(0, 60) ?? '')}${answerText ? ' → ' + esc(answerText.slice(0, 50)) : ''}</span>
    <span class="muted">${r.decidedAt ? new Date(r.decidedAt).toLocaleTimeString() : ''}${r.origin === 'test' ? ' · test' : ''}</span>
  </div>`;
}

function renderQuestions(force) {
  const json = JSON.stringify(questions);
  if (!force && json === lastQuestionsJson) return;
  lastQuestionsJson = json;

  const pending = questions.filter((r) => r.status === 'pending');
  $('question-area').classList.toggle('hidden', pending.length === 0);
  $('pending-questions').innerHTML = pending.map(questionCard).join('');

  const done = questions.filter((r) => r.status !== 'pending');
  $('question-history-box').classList.toggle('hidden', done.length === 0);
  $('question-history').innerHTML = done.slice(0, 15).map(questionHistoryRow).join('');

  const total = pending.length + perms.filter((p) => p.status === 'pending').length;
  document.title = (total ? `(${total}⚠) ` : '') + 'Claude Control Center';
  if (pending.length && navigator.vibrate) navigator.vibrate([150, 80, 150]);
}

$('pending-questions').addEventListener('click', (e) => {
  const opt = e.target.closest('button.q-opt');
  if (opt) {
    const req = questions.find((r) => r.id === opt.dataset.req);
    if (!req) return;
    const q = req.questions.find((x) => x.question === opt.dataset.q);
    const ui = qState(req.id);
    const set = ui.sel[opt.dataset.q] || (ui.sel[opt.dataset.q] = new Set());
    if (q && q.multiSelect) {
      set.has(opt.dataset.label) ? set.delete(opt.dataset.label) : set.add(opt.dataset.label);
    } else {
      set.clear();
      set.add(opt.dataset.label);
    }
    renderQuestions(true);
    return;
  }
  const submit = e.target.closest('button.q-submit');
  if (submit) {
    const req = questions.find((r) => r.id === submit.dataset.req);
    const answers = req && answersFor(req);
    if (!answers) return;
    submit.disabled = true;
    submit.textContent = '…';
    fetch('/api/questions/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: req.id, answers }),
    }).then(async (res) => {
      if (!res.ok) {
        await refreshLists();
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Answer failed — the question may have been resolved elsewhere.');
      }
    }).catch(() => alert('Could not reach the controller.'));
  }
});

$('pending-questions').addEventListener('input', (e) => {
  const field = e.target.closest('input.q-custom');
  if (!field) return;
  qState(field.dataset.req).custom[field.dataset.q] = field.value;
  // Only refresh the submit button state — never rebuild DOM while typing.
  const req = questions.find((r) => r.id === field.dataset.req);
  const btn = document.querySelector(`button.q-submit[data-req="${CSS.escape(field.dataset.req)}"]`);
  if (req && btn) btn.disabled = answersFor(req) === null;
});

$('test-question').addEventListener('click', () => {
  fetch('/api/test/question', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  }).catch(() => alert('Could not reach the controller.'));
});

/* ---------- Tier 3B: controller-owned sessions ---------- */

let ownedSessions = [];
let ownedSeqSeen = 0;
let openSessionId = null;   // controller session shown in the detail drawer (null = none)
let openTerminalPid = null; // discovered terminal session shown in the detail drawer (read-only)
let sendingPrompt = false;  // guards against duplicate in-flight prompt submits
let stopArmed = false;      // two-step "Stop session" confirm is showing
let stoppingId = null;      // a stop is in flight; awaiting the authoritative 'exited'

const SESSION_STATE = {
  idle:               { label: 'IDLE',                 cls: 'lc-idle' },
  working:            { label: 'WORKING',              cls: 'lc-working' },
  waiting_permission: { label: 'WAITING · PERMISSION', cls: 'lc-permission' },
  waiting_question:   { label: 'WAITING · QUESTION',   cls: 'lc-question' },
  ended:              { label: 'ENDED',                cls: 'lc-exited' },
  stopped:            { label: 'STOPPED',              cls: 'lc-exited' },
};

/** Unified, display-facing state — folds pending permission/question into the SDK state. */
function sessionUiState(s) {
  if (s.state === 'exited' || s.state === 'error') {
    return s.exitReason === 'stopped' ? 'stopped' : 'ended';
  }
  const sid = s.claudeSessionId || s.id;
  if (perms.some((p) => p.sessionId === sid && p.status === 'pending')) return 'waiting_permission';
  if (questions.some((q) => q.sessionId === sid && q.status === 'pending')) return 'waiting_question';
  if (s.state === 'idle') return 'idle';
  return 'working';
}

function sessionBadge(uiState) {
  const info = SESSION_STATE[uiState] || SESSION_STATE.ended;
  return `<span class="lc-badge ${info.cls}">${esc(info.label)}</span>`;
}

/** Compact card in the Controller Sessions list — click / Open opens the detail drawer. */
function ownedCard(s) {
  const ui = sessionUiState(s);
  const last = s.output.length ? s.output[s.output.length - 1].text : '';
  return `<div class="owned-card" role="button" tabindex="0" data-open="${esc(s.id)}">
    <div class="owned-head">
      <span class="owned-proj">${esc(s.project)}</span>
      ${sessionBadge(ui)}
    </div>
    <div class="owned-dir muted" title="${esc(s.cwd)}">${esc(s.cwd)}</div>
    ${last ? `<div class="owned-preview muted">${esc(last.slice(0, 120))}</div>` : ''}
    <div class="owned-card-actions">
      <button class="owned-open btn-allow" data-open="${esc(s.id)}">Open</button>
    </div>
  </div>`;
}

function renderOwned() {
  const box = $('owned-list');
  box.innerHTML = ownedSessions.length
    ? ownedSessions.map(ownedCard).join('')
    : '<div class="muted owned-empty">No controller sessions yet — launch one above.</div>';
}

function applyOwned(payload) {
  if (!payload || typeof payload.seq !== 'number' || payload.seq <= ownedSeqSeen) return;
  ownedSeqSeen = payload.seq;
  ownedSessions = payload.sessions;
  renderOwned();
  renderSessionDetail();
}

/* ----- controller session detail drawer ----- */

function outputHtml(s) {
  return s.output.length
    ? s.output.map((o) => `<div class="owned-out owned-out-${esc(o.role)}">${esc(o.text)}</div>`).join('')
    : '<div class="muted">No output yet…</div>';
}

function composerHtml(s, ui) {
  if (ui === 'ended' || ui === 'stopped') {
    stoppingId = null;
    const why = s.exitReason && s.exitReason !== 'stopped' ? ' — ' + esc(s.exitReason) : '';
    return `<div class="sd-ended">
      <div class="sd-ended-msg">Session ${ui === 'stopped' ? 'stopped' : 'ended'}${why}.</div>
      <div class="sd-ended-actions">
        <button class="sd-btn" data-close-detail>Close</button>
        <button class="sd-btn sd-btn-accent" data-new-session>+ New session</button>
      </div>
    </div>`;
  }
  const stop = stopArmed
    ? `<div class="sd-stop-confirm">
         <span>Stop this Claude session?</span>
         <button class="sd-btn" data-stop-cancel>Cancel</button>
         <button class="sd-btn sd-btn-danger" data-stop-confirm="${esc(s.id)}">Stop session</button>
       </div>`
    : `<div class="sd-stop-row"><button class="sd-btn sd-btn-stop" data-stop-arm>Stop session</button></div>`;

  if (stoppingId === s.id) return `<div class="sd-note">⏳ Stopping session…</div>${stop}`;
  if (ui === 'waiting_permission') return `<div class="sd-note sd-note-wait">⏳ Waiting for your permission decision above.</div>${stop}`;
  if (ui === 'waiting_question') return `<div class="sd-note sd-note-wait">❓ Answer Claude's question above to continue.</div>${stop}`;
  if (ui === 'working') return `<div class="sd-note sd-working"><span class="sd-spin"></span> Claude is working…</div>${stop}`;
  // idle
  return `<div class="sd-compose">
      <input id="sd-input" class="sd-input" type="text" autocomplete="off" placeholder="Ask Claude anything…" data-id="${esc(s.id)}" />
      <button id="sd-send" class="sd-send btn-allow" data-send="${esc(s.id)}">Send</button>
    </div>${stop}`;
}

/** Capture/restore the text field the user is typing in, so SSE re-renders don't interrupt. */
function captureTyping() {
  const a = document.activeElement;
  if (!a) return null;
  if (a.id === 'sd-input') return { kind: 'composer', val: a.value, caret: a.selectionStart };
  if (a.classList && a.classList.contains('q-custom') && a.closest('#sd-cards')) {
    return { kind: 'qcustom', req: a.dataset.req, q: a.dataset.q, val: a.value, caret: a.selectionStart };
  }
  return null;
}
function restoreTyping(t) {
  if (!t) return;
  let el = null;
  if (t.kind === 'composer') el = $('sd-input');
  else if (t.kind === 'qcustom') el = $('sd-cards').querySelector(`.q-custom[data-req="${CSS.escape(t.req)}"][data-q="${CSS.escape(t.q)}"]`);
  if (el && !el.disabled) { el.value = t.val; el.focus(); try { el.setSelectionRange(t.caret, t.caret); } catch {} }
}

function renderSessionDetail() {
  if (!$('drawer-session').classList.contains('open')) return;
  if (openTerminalPid != null) return renderTerminalDetail();
  if (openSessionId) return renderOwnedDetail();
}

/** Read-only detail for a discovered terminal session — no prompting is possible. */
function renderTerminalDetail() {
  const proc = snapshot && snapshot.processes.find((p) => p.pid === openTerminalPid && !p.isChild);
  if (!proc) {
    $('sd-title').textContent = 'Terminal session';
    $('sd-meta').innerHTML = '';
    $('sd-cards').innerHTML = '';
    $('sd-output').innerHTML = '<div class="muted">This terminal session is no longer running.</div>';
    $('sd-footer').innerHTML = '<div class="sd-note">This session has ended. <button class="sd-btn" data-close-detail>Close</button></div>';
    return;
  }
  const rec = sessionForPid(proc.pid);
  const bcls = { active: 'lc-working', idle: 'lc-idle', unknown: 'lc-unknown' }[proc.activity] || 'lc-unknown';
  const blabel = { active: 'ACTIVE', idle: 'IDLE', unknown: '…' }[proc.activity] || proc.activity;
  $('sd-title').innerHTML = `${esc(proc.projectName ?? 'terminal session')} <span class="lc-badge ${bcls}">${esc(blabel)}</span>`;
  $('sd-meta').innerHTML = `
    <div class="sd-meta-row"><span class="sd-k">Type</span><span class="sd-v">Terminal session${proc.source === 'vscode' ? ' · VS Code' : ''} (observed)</span></div>
    <div class="sd-meta-row"><span class="sd-k">Directory</span><span class="sd-v mono">${esc(proc.cwdDisplay ?? proc.cwd ?? '—')}</span></div>
    <div class="sd-meta-row"><span class="sd-k">Session</span><span class="sd-v mono">${rec ? esc(rec.sessionId) : '—'}</span></div>
    <div class="sd-meta-row"><span class="sd-k">PID / State</span><span class="sd-v">${proc.pid} · ${esc(proc.state)}${rec ? ' · ' + esc((LIFECYCLE[rec.state] || {}).label ?? rec.state) : ''}</span></div>
    <div class="sd-meta-row"><span class="sd-k">CPU / Mem</span><span class="sd-v">${proc.cpuPercent}% · ${proc.memoryMb != null ? proc.memoryMb + ' MB' : '–'}</span></div>
    <div class="sd-meta-row"><span class="sd-k">Uptime</span><span class="sd-v">${fmtDuration(Date.now() - proc.startedAt)}</span></div>
    <div class="sd-meta-row"><span class="sd-k">Version</span><span class="sd-v">${esc(proc.version ?? 'unknown')}</span></div>`;
  $('sd-cards').innerHTML = '';
  $('sd-output').innerHTML = `<div class="sd-cmd mono">${esc(proc.command)}</div>`
    + '<div class="muted sd-terminal-note">CCC observes this process via /proc; it has no access to the conversation transcript, so live output isn’t available here.</div>';
  $('sd-footer').innerHTML = '<div class="sd-note sd-note-disabled">🔒 Remote prompting isn’t available for terminal sessions. Prompt it in the terminal directly, or launch a controller session to prompt from here.</div>';
}

function renderOwnedDetail() {
  const s = ownedSessions.find((x) => x.id === openSessionId);
  if (!s) {
    $('sd-title').textContent = 'Controller session';
    $('sd-meta').innerHTML = '';
    $('sd-cards').innerHTML = '';
    $('sd-output').innerHTML = '<div class="muted">This session is no longer available.</div>';
    $('sd-footer').innerHTML = '<div class="sd-ended"><div class="sd-ended-msg">Session ended.</div>'
      + '<div class="sd-ended-actions"><button class="sd-btn" data-close-detail>Close</button></div></div>';
    return;
  }
  const ui = sessionUiState(s);
  const typing = captureTyping();

  $('sd-title').innerHTML = `${esc(s.project)} ${sessionBadge(ui)}`;
  $('sd-meta').innerHTML = `
    <div class="sd-meta-row"><span class="sd-k">Directory</span><span class="sd-v mono">${esc(s.cwd)}</span></div>
    <div class="sd-meta-row"><span class="sd-k">Session</span><span class="sd-v mono">${s.claudeSessionId ? esc(s.claudeSessionId) : '—'}</span></div>
    <div class="sd-meta-row"><span class="sd-k">Last active</span><span class="sd-v">${fmtDuration(Date.now() - s.lastActivityAt)} ago</span></div>`;

  const sid = s.claudeSessionId || s.id;
  const pendPerm = perms.filter((p) => p.sessionId === sid && p.status === 'pending');
  const pendQ = questions.filter((q) => q.sessionId === sid && q.status === 'pending');

  // Measure scroll position BEFORE mutating, so we can keep following the output.
  const scroll = $('sd-scroll');
  const wasAtBottom = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 60;

  $('sd-cards').innerHTML = pendPerm.map(permCard).join('') + pendQ.map(questionCard).join('');
  $('sd-output').innerHTML = outputHtml(s);
  $('sd-footer').innerHTML = composerHtml(s, ui);

  if (pendPerm.length || pendQ.length) scroll.scrollTop = 0;        // surface the request
  else if (wasAtBottom) scroll.scrollTop = scroll.scrollHeight;      // follow the output

  restoreTyping(typing);
}

function openSessionDetail(id) {
  openSessionId = id;
  openTerminalPid = null;
  stopArmed = false;
  openDrawer($('drawer-session'));
  renderSessionDetail();
}

function openTerminalDetail(pid) {
  openTerminalPid = pid;
  openSessionId = null;
  stopArmed = false;
  openDrawer($('drawer-session'));
  renderSessionDetail();
}

function showSdError(text) {
  const el = $('sd-error');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(showSdError._t);
  showSdError._t = setTimeout(() => el.classList.add('hidden'), 4500);
}

function sendComposer(id) {
  if (sendingPrompt) return;
  const inp = $('sd-input');
  const text = inp && inp.value.trim();
  if (!text) return;
  sendingPrompt = true;
  if (inp) inp.disabled = true;
  const btn = $('sd-send');
  if (btn) { btn.disabled = true; btn.textContent = '…'; }
  fetch('/api/owned/prompt', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, text }),
  }).then(async (r) => {
    if (!r.ok) {
      showSdError('Send failed: ' + ((await r.json().catch(() => ({}))).error || r.status));
      if (inp) inp.disabled = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Send'; }
    } else if (inp) {
      inp.value = ''; // SSE flips the session to WORKING and re-renders the composer
    }
  }).catch(() => {
    showSdError('Could not reach the controller.');
    if (inp) inp.disabled = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Send'; }
  }).finally(() => { sendingPrompt = false; });
}

function stopSession(id) {
  fetch('/api/owned/stop', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  }).then(async (r) => {
    if (!r.ok && r.status !== 202) {
      showSdError('Stop failed: ' + ((await r.json().catch(() => ({}))).error || r.status));
      stoppingId = null;
      renderSessionDetail();
    }
    // On success the authoritative 'exited' state arrives over the owned SSE stream.
  }).catch(() => { showSdError('Could not reach the controller.'); stoppingId = null; renderSessionDetail(); });
}

$('owned-launch').addEventListener('click', () => {
  const cwd = $('owned-cwd').value.trim();
  const prompt = $('owned-prompt').value.trim();
  const msg = $('owned-launch-msg');
  const setMsg = (text, kind) => {
    msg.textContent = text || '';
    msg.className = 'owned-launch-msg' + (text ? ' ' + (kind || '') : ' hidden');
  };
  if (!cwd || !prompt) { setMsg('Directory and first prompt are both required.', 'err'); return; }
  const btn = $('owned-launch'); btn.disabled = true; btn.textContent = 'Launching…';
  setMsg('Launching…', '');
  fetch('/api/owned/launch', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cwd, prompt }),
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg('Launch failed: ' + (data.error || r.status), 'err'); return; }
    $('owned-prompt').value = '';
    $('owned-launcher').open = false;
    setMsg('', '');
    if (data.session && data.session.id) {
      ownedSessions = [data.session, ...ownedSessions.filter((s) => s.id !== data.session.id)];
      renderOwned();
      openSessionDetail(data.session.id); // show the new session immediately
    }
  }).catch(() => setMsg('Could not reach the controller.', 'err'))
    .finally(() => { btn.disabled = false; btn.textContent = 'LAUNCH'; });
});

// Open a session from its list card (click or keyboard).
$('owned-list').addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) openSessionDetail(open.dataset.open);
});
$('owned-list').addEventListener('keydown', (e) => {
  const card = e.target.closest('.owned-card[data-open]');
  if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openSessionDetail(card.dataset.open); }
});

// All interactions inside the session detail drawer (composer, stop, and the
// reused permission/question cards) are delegated here.
$('drawer-session').addEventListener('click', (e) => {
  const t = e.target;
  const permBtn = t.closest('.perm-actions button[data-id][data-decision]');
  if (permBtn) { decide(permBtn.dataset.id, permBtn.dataset.decision, permBtn); return; }
  const opt = t.closest('button.q-opt');
  if (opt) {
    const req = questions.find((r) => r.id === opt.dataset.req);
    if (!req) return;
    const q = req.questions.find((x) => x.question === opt.dataset.q);
    const set = qState(req.id).sel[opt.dataset.q] || (qState(req.id).sel[opt.dataset.q] = new Set());
    if (q && q.multiSelect) { set.has(opt.dataset.label) ? set.delete(opt.dataset.label) : set.add(opt.dataset.label); }
    else { set.clear(); set.add(opt.dataset.label); }
    renderSessionDetail();
    renderQuestions(true);
    return;
  }
  const qsubmit = t.closest('button.q-submit');
  if (qsubmit) {
    const req = questions.find((r) => r.id === qsubmit.dataset.req);
    const answers = req && answersFor(req);
    if (!answers) return;
    qsubmit.disabled = true; qsubmit.textContent = '…';
    fetch('/api/questions/answer', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: req.id, answers }),
    }).then(async (res) => {
      if (!res.ok) { await refreshLists(); showSdError((await res.json().catch(() => ({}))).error || 'Answer failed.'); }
    }).catch(() => showSdError('Could not reach the controller.'));
    return;
  }
  const send = t.closest('button[data-send]');
  if (send) { sendComposer(send.dataset.send); return; }
  if (t.closest('[data-stop-arm]')) { stopArmed = true; renderSessionDetail(); return; }
  if (t.closest('[data-stop-cancel]')) { stopArmed = false; renderSessionDetail(); return; }
  const stopC = t.closest('[data-stop-confirm]');
  if (stopC) { stopArmed = false; stoppingId = stopC.dataset.stopConfirm; stopSession(stopC.dataset.stopConfirm); renderSessionDetail(); return; }
  if (t.closest('[data-close-detail]')) { closeDrawers(); return; }
  if (t.closest('[data-new-session]')) { closeDrawers(); $('owned-launcher').open = true; $('owned-cwd').focus(); return; }
});

$('drawer-session').addEventListener('input', (e) => {
  const field = e.target.closest('input.q-custom');
  if (!field) return;
  qState(field.dataset.req).custom[field.dataset.q] = field.value;
  const req = questions.find((r) => r.id === field.dataset.req);
  const btn = $('sd-cards').querySelector(`button.q-submit[data-req="${CSS.escape(field.dataset.req)}"]`);
  if (req && btn) btn.disabled = answersFor(req) === null;
});

$('drawer-session').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'sd-input') { e.preventDefault(); sendComposer(e.target.dataset.id); }
});

/* ---------- live updates ---------- */

// Monotonic guards: payloads carry a server-side seq; anything not newer than
// what we've applied is discarded, so a stale event can never resurrect a card.
let permSeqSeen = 0;
let quesSeqSeen = 0;

function applyPerms(payload) {
  if (!payload || typeof payload.seq !== 'number' || payload.seq <= permSeqSeen) return;
  permSeqSeen = payload.seq;
  perms = payload.requests;
  renderPerms();
  renderSessionDetail(); // reflect a pending/resolved permission inside the open session
}

function applyQues(payload) {
  if (!payload || typeof payload.seq !== 'number' || payload.seq <= quesSeqSeen) return;
  quesSeqSeen = payload.seq;
  questions = payload.requests;
  renderQuestions(false);
  renderSessionDetail(); // reflect a pending/resolved question inside the open session
}

/** Authoritative re-fetch — used on tab wake and after a 409, not just SSE. */
async function refreshLists() {
  try {
    const [p, q] = await Promise.all([
      fetch('/api/permissions'),
      fetch('/api/questions'),
    ]);
    // Auth expired/revoked (cookie no longer valid) — send this device to pairing.
    if (p.status === 401 || q.status === 401) {
      location.href = '/pair';
      return;
    }
    applyPerms(await p.json());
    applyQues(await q.json());
    const o = await fetch('/api/owned');
    if (o.ok) applyOwned(await o.json());
  } catch {
    /* controller unreachable — the SSE banner already signals this */
  }
}

// Mobile browsers suspend background tabs and silently kill SSE; on wake,
// re-fetch immediately instead of trusting the frozen DOM.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshLists();
});

const es = new EventSource('/api/events');

es.addEventListener('permissions', (e) => {
  applyPerms(JSON.parse(e.data));
});

es.addEventListener('registry', (e) => {
  registry = JSON.parse(e.data).sessions;
  renderRegistry();
  if (snapshot) render(); // refresh session rows on process cards
});

es.addEventListener('questions', (e) => {
  applyQues(JSON.parse(e.data));
});

es.addEventListener('owned', (e) => {
  applyOwned(JSON.parse(e.data));
});

es.addEventListener('snapshot', (e) => {
  snapshot = JSON.parse(e.data);
  lastReceived = Date.now();
  $('conn').className = 'conn ok';
  $('conn').innerHTML = '<span class="dot"></span> live';
  $('banner').classList.add('hidden');
  render();
  renderFooter();
  if (openTerminalPid != null) renderSessionDetail(); // keep the open terminal detail live
});

es.onerror = () => {
  $('conn').className = 'conn err';
  $('conn').innerHTML = '<span class="dot"></span> reconnecting…';
  $('banner').classList.remove('hidden');
};

// Keep relative times and expiry countdowns ticking between snapshots.
setInterval(() => {
  renderFooter();
  if (snapshot) render();
  // Refresh the open session detail only while it has a pending request (its
  // composer is disabled then, so no typing can be interrupted).
  if (openSessionId) {
    const s = ownedSessions.find((x) => x.id === openSessionId);
    const sid = s && (s.claudeSessionId || s.id);
    if (s && (perms.some((p) => p.sessionId === sid && p.status === 'pending')
      || questions.some((q) => q.sessionId === sid && q.status === 'pending'))) {
      renderSessionDetail();
    }
  }
}, 5000);

/* ---------- Right-side drawers: permission history, ended sessions, session detail ----------
   The two history triggers keep their original ids, so renderPerms()/renderRegistry()
   still toggle their .hidden and fill #perm-history / #registry-list unchanged. The same
   open/close mechanics are reused by the controller-session detail drawer. */
function closeDrawers() {
  for (const d of document.querySelectorAll('.drawer.open')) {
    d.classList.remove('open');
    d.setAttribute('aria-hidden', 'true');
  }
  const backdrop = $('drawer-backdrop');
  if (backdrop) backdrop.classList.remove('show');
}

function openDrawer(drawer) {
  if (!drawer) return;
  closeDrawers();
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  const backdrop = $('drawer-backdrop');
  if (backdrop) backdrop.classList.add('show');
  const closeBtn = drawer.querySelector('.drawer-close');
  if (closeBtn) closeBtn.focus();
}

(function initDrawers() {
  const triggers = { 'perm-history-box': $('drawer-perm'), 'registry-box': $('drawer-registry') };
  for (const [triggerId, drawer] of Object.entries(triggers)) {
    const trigger = $(triggerId);
    if (trigger) trigger.addEventListener('click', () => openDrawer(drawer));
  }
  const backdrop = $('drawer-backdrop');
  if (backdrop) backdrop.addEventListener('click', closeDrawers);
  for (const btn of document.querySelectorAll('.drawer-close')) {
    btn.addEventListener('click', closeDrawers);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawers(); });
})();

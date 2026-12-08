#!/usr/bin/env node
/**
 * Claude Code lifecycle hook → Claude Control Center forwarder.
 * Used for SessionStart, UserPromptSubmit, Stop, SessionEnd, and Notification.
 *
 * Fire-and-forget: POSTs session lifecycle METADATA to the controller and
 * exits 0 no matter what. It prints NOTHING to stdout — Stop/UserPromptSubmit
 * hook output has semantics (blocking / context injection) we must never
 * trigger — and it never blocks the session for more than ~2.5s.
 *
 * Privacy: only whitelisted metadata fields are forwarded. Conversation
 * content (`prompt`, `last_assistant_message`, `message`, tool payloads)
 * never leaves the hook.
 *
 * argv[2], when present, is the Notification matcher type (the hook config
 * registers one entry per matcher, e.g. "permission_prompt").
 */

import { readlinkSync, readFileSync } from 'node:fs';

const CONTROLLER = process.env.CCC_URL ?? 'http://127.0.0.1:8600';
const WHITELIST = [
  'hook_event_name',
  'session_id',
  'transcript_path',
  'cwd',
  'permission_mode',
  'reason',
  'source',
  'session_title',
  'notification_type',
];

/** Walk our own ancestry — one of these PIDs is the Claude session process. */
function ancestors() {
  const chain = [];
  let pid = process.ppid;
  for (let i = 0; i < 6 && pid > 1; i++) {
    let exe = null;
    try {
      exe = readlinkSync(`/proc/${pid}/exe`);
    } catch {
      /* process may be short-lived shell */
    }
    chain.push({ pid, exe });
    try {
      const status = readFileSync(`/proc/${pid}/status`, 'utf8');
      pid = Number(/^PPid:\s+(\d+)/m.exec(status)?.[1] ?? 0);
    } catch {
      break;
    }
  }
  return chain;
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', async () => {
  try {
    const raw = JSON.parse(input);
    const payload = { ancestors: ancestors() };
    for (const key of WHITELIST) {
      if (raw[key] !== undefined) payload[key] = raw[key];
    }
    if (process.argv[2] && !payload.notification_type) {
      payload.notification_type = process.argv[2];
    }
    await fetch(`${CONTROLLER}/api/hook/lifecycle-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    // Controller down or malformed input — never disturb the session.
  }
  process.exit(0);
});

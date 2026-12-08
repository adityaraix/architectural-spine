#!/usr/bin/env node
/**
 * Claude Code PermissionRequest hook → Claude Control Center forwarder.
 *
 * NOT active until YOU wire it into your Claude Code settings (see README,
 * "Enabling remote approvals"). Claude Code runs this script when it is about
 * to show a permission prompt; the script forwards the request to the
 * controller and waits for a decision made on the dashboard.
 *
 * Safety model:
 * - dashboard ALLOW  → prints {"hookSpecificOutput": {..., "permissionDecision": "allow"}}
 * - dashboard DENY   → prints the same with "deny" (+ reason, relayed to Claude)
 * - no decision in time, controller down, any error
 *                    → prints NOTHING and exits 0, so Claude Code falls back to
 *                      its normal interactive prompt in the terminal.
 * Nothing is ever auto-approved.
 */

const CONTROLLER = process.env.CCC_URL ?? 'http://127.0.0.1:8600';
const WAIT_MS = Math.min(240_000, Number(process.env.CCC_WAIT_MS) || 60_000);

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', async () => {
  try {
    const res = await fetch(`${CONTROLLER}/api/hook/permission-request?wait_ms=${WAIT_MS}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: input,
      signal: AbortSignal.timeout(WAIT_MS + 10_000),
    });
    const out = await res.json();
    if (out && typeof out === 'object' && out.hookSpecificOutput) {
      process.stdout.write(JSON.stringify(out));
    }
  } catch {
    // Controller unreachable or timed out → say nothing → normal prompt appears.
  }
  process.exit(0);
});

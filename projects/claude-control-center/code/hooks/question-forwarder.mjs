#!/usr/bin/env node
/**
 * Claude Code AskUserQuestion hooks → Claude Control Center forwarder.
 * Registered for BOTH PreToolUse and PostToolUse with matcher "AskUserQuestion";
 * behavior switches on hook_event_name:
 *
 * PreToolUse (question about to be shown):
 *   Forwards the question to the controller and long-polls for a dashboard
 *   answer. Dashboard answer → prints the official PreToolUse output
 *   ({permissionDecision: "allow", updatedInput: {questions, answers}}) so the
 *   tool runs with the chosen answers and no terminal dialog appears.
 *   No answer in time / controller down / any error → prints NOTHING and exits
 *   0, so the normal interactive dialog appears in the terminal.
 *   An answer is NEVER invented.
 *
 * PostToolUse (question was answered — on either surface):
 *   Fire-and-forget notification so stale dashboard cards clear. Prints
 *   nothing (PostToolUse stdout has semantics we must never trigger).
 */

const CONTROLLER = process.env.CCC_URL ?? 'http://127.0.0.1:8600';
const WAIT_MS = Math.min(240_000, Number(process.env.CCC_QUESTION_WAIT_MS) || 120_000);

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', async () => {
  try {
    const raw = JSON.parse(input);
    if (raw.hook_event_name === 'PostToolUse') {
      await fetch(`${CONTROLLER}/api/hook/question-answered`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: raw.session_id,
          tool_use_id: raw.tool_use_id,
          tool_response: raw.tool_response,
        }),
        signal: AbortSignal.timeout(2500),
      });
    } else {
      const res = await fetch(`${CONTROLLER}/api/hook/question?wait_ms=${WAIT_MS}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: input,
        signal: AbortSignal.timeout(WAIT_MS + 10_000),
      });
      const out = await res.json();
      if (out && typeof out === 'object' && out.hookSpecificOutput) {
        process.stdout.write(JSON.stringify(out));
      }
    }
  } catch {
    // Fall through to the normal terminal dialog.
  }
  process.exit(0);
});

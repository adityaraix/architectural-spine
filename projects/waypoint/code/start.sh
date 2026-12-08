#!/usr/bin/env bash
# Runs the whole app in fast (production) mode: the API on :4000 and the web app on :3000.
#   ./start.sh          build both, then start them
#   ./start.sh --quick  start without rebuilding (when nothing changed)
# Stop both with Ctrl+C. Needs Postgres running and backend/.env set up (see backend/README.md).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"

if [ "${1:-}" != "--quick" ]; then
  echo "Building the API..."
  (cd "$ROOT/backend" && pnpm build)
  echo "Building the web app..."
  (cd "$ROOT/frontend" && env -u NODE_ENV pnpm build)
fi

# The API applies any new database migrations itself on start in Docker; here do it explicitly.
(cd "$ROOT/backend" && pnpm exec prisma migrate deploy)

cleanup() { kill "${API_PID:-0}" "${WEB_PID:-0}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

(cd "$ROOT/backend" && pnpm start) & API_PID=$!
(cd "$ROOT/frontend" && env -u NODE_ENV pnpm exec next start -p 3000) & WEB_PID=$!

echo "API  -> http://localhost:4000"
echo "App  -> http://localhost:3000"
wait

#!/usr/bin/env bash
# Dumps the database DATABASE_URL points at to a gzipped SQL file.
#
# Usage:
#   DATABASE_URL=postgres://user:pass@host:5432/db ./scripts/backup.sh [output-dir]
#
# See ../README.md "Backups" for the restore procedure and how this is meant
# to run nightly via .github/workflows/backup.yml.
set -euo pipefail

OUTPUT_DIR="${1:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is not set" >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
DUMP_FILE="$OUTPUT_DIR/waypoint-${TIMESTAMP}.sql.gz"

pg_dump "$DATABASE_URL" --no-owner --no-privileges | gzip > "$DUMP_FILE"

echo "Backup written to $DUMP_FILE ($(du -h "$DUMP_FILE" | cut -f1))"

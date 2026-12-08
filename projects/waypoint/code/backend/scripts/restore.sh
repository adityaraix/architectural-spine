#!/usr/bin/env bash
# Restores a gzipped SQL dump (from backup.sh) into a target database.
#
# Usage:
#   ./scripts/restore.sh <dump-file.sql.gz> <target-database-url>
#
# The target database should be empty. This is a destructive operation on
# whatever DATABASE_URL you pass, so double-check it before running.
set -euo pipefail

DUMP_FILE="${1:?Usage: restore.sh <dump-file.sql.gz> <target-database-url>}"
TARGET_URL="${2:?Usage: restore.sh <dump-file.sql.gz> <target-database-url>}"

if [ ! -f "$DUMP_FILE" ]; then
  echo "Dump file not found: $DUMP_FILE" >&2
  exit 1
fi

gunzip -c "$DUMP_FILE" | psql "$TARGET_URL" --set ON_ERROR_STOP=on

echo "Restored $DUMP_FILE into $TARGET_URL"

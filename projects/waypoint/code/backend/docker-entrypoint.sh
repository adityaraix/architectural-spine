#!/bin/sh
# Applies any pending migrations, then starts the server. Safe to run on
# every container start for a single-instance personal deployment -- there's
# no multi-replica race to worry about at this scale.
set -e

npx prisma migrate deploy
exec node dist/server.js

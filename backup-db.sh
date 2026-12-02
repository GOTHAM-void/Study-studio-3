#!/usr/bin/env bash
# Free-tier Supabase PostgreSQL backup helper.
# Usage: DATABASE_URL="postgres://..." ./scripts/backup-db.sh
# Restore: psql "$DATABASE_URL" < backups/backup_YYYYMMDD_HHMMSS.sql

set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Error: DATABASE_URL environment variable is required." >&2
  exit 1
fi

mkdir -p backups
STAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT="backups/backup_${STAMP}.sql"

pg_dump --no-owner --no-acl --clean --if-exists "$DATABASE_URL" > "$OUT"
echo "Backup written to $OUT ($(wc -c < "$OUT") bytes)"

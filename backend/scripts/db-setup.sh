#!/usr/bin/env bash
# ─── OpportunityOS — local Postgres setup (no Docker) ────────────────────────
# Creates the database, enables extensions, pushes the Prisma schema, seeds.
#
# Usage (from the backend/ folder, in Git Bash):
#   PGPASSWORD=yourpostgrespassword bash scripts/db-setup.sh
#
# Or just run it and it will prompt for the password:
#   bash scripts/db-setup.sh
#
# Override defaults with env vars if needed:
#   PGUSER=postgres PGHOST=localhost PGPORT=5432 DB_NAME=opportunityos
set -euo pipefail

PGUSER="${PGUSER:-postgres}"
PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5432}"
DB_NAME="${DB_NAME:-opportunityos}"

# Find psql (Windows Postgres install, or PATH)
if command -v psql >/dev/null 2>&1; then
  PSQL="psql"
elif [ -x "/c/Program Files/PostgreSQL/18/bin/psql" ]; then
  PSQL="/c/Program Files/PostgreSQL/18/bin/psql"
else
  echo "✗ psql not found. Add PostgreSQL's bin folder to PATH." >&2
  exit 1
fi

# Password: from env, else prompt
if [ -z "${PGPASSWORD:-}" ]; then
  read -rsp "Postgres password for user '$PGUSER': " PGPASSWORD
  echo
fi
export PGPASSWORD

BACKEND_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$BACKEND_DIR"

echo "→ Testing connection ($PGUSER@$PGHOST:$PGPORT)…"
"$PSQL" -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d postgres -w -tAc "select 1" >/dev/null

echo "→ Creating database '$DB_NAME' (if it doesn't exist)…"
EXISTS="$("$PSQL" -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d postgres -w -tAc \
  "select 1 from pg_database where datname='$DB_NAME'")"
if [ "$EXISTS" != "1" ]; then
  "$PSQL" -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d postgres -w -c "CREATE DATABASE \"$DB_NAME\""
  echo "  created."
else
  echo "  already exists."
fi

echo "→ Enabling extensions (uuid-ossp, pg_trgm)…"
"$PSQL" -U "$PGUSER" -h "$PGHOST" -p "$PGPORT" -d "$DB_NAME" -w -c \
  'CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; CREATE EXTENSION IF NOT EXISTS pg_trgm;'

# Write DATABASE_URL into backend/.env (create from example if missing)
DB_URL="postgresql://$PGUSER:$PGPASSWORD@$PGHOST:$PGPORT/$DB_NAME?schema=public"
if [ ! -f .env ]; then cp .env.example .env; fi
if grep -q '^DATABASE_URL=' .env; then
  # Replace the existing line (use a temp file — portable across sed versions)
  grep -v '^DATABASE_URL=' .env > .env.tmp
  echo "DATABASE_URL=$DB_URL" >> .env.tmp
  mv .env.tmp .env
else
  echo "DATABASE_URL=$DB_URL" >> .env
fi
echo "→ Wrote DATABASE_URL to backend/.env"

echo "→ Pushing Prisma schema…"
npx prisma db push

echo "→ Seeding demo data…"
npm run db:seed || echo "  (seed skipped or failed — non-fatal)"

echo ""
echo "✓ Database ready. Start the API with:  npm run start:dev"

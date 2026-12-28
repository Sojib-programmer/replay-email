#!/bin/sh
# Apply the Replay schema to YOUR Supabase Postgres, in dependency order.
# Usage: DATABASE_URL='postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres' ./self-host/apply-schema.sh [--with-retention]
# Run once on a fresh project. Files are the same SQL the managed service
# applied; this script only fixes the order (no second copy of the schema).
set -eu
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?set DATABASE_URL to your Supabase Postgres connection string}"
command -v psql >/dev/null || { echo "psql not found — install postgresql-client"; exit 1; }

FILES="
drizzle/migrations/0000_create_api_keys_and_emails.sql
drizzle/migrations/0001_create_domains_and_webhooks.sql
drizzle/migrations/0002_add_email_delivery_result.sql
docs/plan-coupon-migration.sql
docs/aws-ses-suppressions-migration.sql
docs/webhook-deliveries-migration.sql
docs/hardening-migration-2026-12-21.sql
docs/provider-id-index-migration.sql
docs/mailbox-migration.sql
docs/mcp-oauth-migration.sql
docs/payment-requests-migration.sql
docs/launch-plan-migration.sql
docs/credit-packs-migration.sql
docs/auth-login-attempts-migration.sql
docs/db-perf-migration-2026-12-26.sql
"
if [ "${1:-}" = "--with-retention" ]; then
  FILES="$FILES
docs/retention-deletion-migration.sql"
fi

for f in $FILES; do
  echo "== $f"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
echo "Schema applied. Next: docker compose up -d --build (see self-host/README.md)"

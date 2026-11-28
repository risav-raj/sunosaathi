#!/bin/sh
set -e

echo "[Suno Saathi] Applying Cloudflare D1 schema migrations (local)..."
npx wrangler d1 execute sunosaathi-db --local --file=migrations/0001_init.sql --yes
npx wrangler d1 execute sunosaathi-db --local --file=migrations/0002_portal_settings.sql --yes
npx wrangler d1 execute sunosaathi-db --local --file=migrations/0003_departments_notifications_retention.sql --yes || true
npx wrangler d1 execute sunosaathi-db --local --file=migrations/0004_super_admin_and_security.sql --yes || true

echo "[Suno Saathi] Seeding demo accounts and sample complaints (local)..."
npx wrangler d1 execute sunosaathi-db --local --file=migrations/seed.sql --yes

echo "[Suno Saathi] Starting Cloudflare Pages Functions + SPA at http://0.0.0.0:3000 ..."
exec npx wrangler pages dev dist --port=3000 --ip=0.0.0.0 --binding DEMO_MODE=true --log-level=info

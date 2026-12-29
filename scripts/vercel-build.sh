#!/bin/sh
# Vercel build: apply Prisma migrations to Neon, then build the app.
# Migrations run only for production deploys. Preview builds share no schema rollout with
# production, so an unmerged PR's migration can never reach the production database.
set -eu
if [ "${VERCEL_ENV:-}" = "production" ]; then
  pnpm prisma migrate deploy
else
  echo "Skipping prisma migrate deploy (VERCEL_ENV=${VERCEL_ENV:-unset})"
fi
pnpm build

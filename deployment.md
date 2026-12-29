# Knotion Deployment Guide

This document provides detailed instructions for deploying Knotion to Vercel.

## Prerequisites

- A GitHub repository with your Knotion codebase
- A Vercel account
- Google OAuth credentials

## Setting Up Vercel Project

1. Log in to your [Vercel dashboard](https://vercel.com/dashboard)
2. Click "Add New" → "Project"
3. Import your GitHub repository
4. Configure the project with the following settings:

### Build Settings

- Framework Preset: Next.js
- Build Command: Leave as default (uses `vercel.json`)
- Output Directory: `.next`

### Environment Variables

Add the following environment variables:

```
DATABASE_URL=<Neon pooled connection string (-pooler host)>
DATABASE_URL_UNPOOLED=<Neon direct connection string>
NEXTAUTH_URL=https://your-production-domain.vercel.app
NEXTAUTH_SECRET=your-secure-secret-string
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
PUSHER_APP_ID=your-pusher-app-id
PUSHER_KEY=your-pusher-key
PUSHER_SECRET=your-pusher-secret
PUSHER_CLUSTER=your-pusher-cluster
```

### Production Deployment

Once your environment is configured, click "Deploy" to start the deployment process.

## Setting Up GitHub Actions

The GitHub Actions workflow in `.github/workflows/ci.yml` will run tests and verify the build on every PR.

To use it:
1. Ensure your repository has GitHub Actions enabled
2. Push to your main branch or create a PR
3. Check the "Actions" tab in your GitHub repository to see the workflow run

## Database (Neon Postgres)

Knotion uses Neon Postgres (project `plain-term-05217999`, branch `production`).

1. `DATABASE_URL` is the pooled endpoint the app queries through node-postgres; `DATABASE_URL_UNPOOLED` is the direct endpoint Prisma Migrate needs. `neon env pull` prints both into your local env file.
2. Production deploys run `prisma migrate deploy` before `next build` (`scripts/vercel-build.sh`). Preview builds skip it, so an unmerged migration never reaches production.
3. `/api/health` answers 200 when the app can query the migrated database.

## Troubleshooting

If you encounter deployment issues:

1. Check Vercel build logs for errors
2. Verify that all environment variables are set correctly
3. Ensure that the `vercel.json` file is at the root of your repository
4. Check the build log for `prisma migrate deploy` (production) or the skip line (preview)

## Post-Deployment Verification

After deployment, verify that:

1. The application loads correctly
2. Google OAuth login works
3. Database operations function properly
4. Chrome extension can connect to your deployed API

## Database Backups

Neon keeps point-in-time history (instant restore) for the plan's window; restore by branching from a past timestamp in the Neon console or with `neon branches create --name <restore-name> --parent <ISO timestamp>` (the parent defaults to the `production` branch at that time).

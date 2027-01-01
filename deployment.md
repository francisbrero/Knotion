# HighlightClub Deployment Guide

This document provides detailed instructions for deploying HighlightClub to Vercel.

## Prerequisites

- A GitHub repository with your HighlightClub codebase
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
NEXTAUTH_URL=https://club.spraiandprai.com
NEXTAUTH_SECRET=your-secure-secret-string
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
PUSHER_APP_ID=your-pusher-app-id
PUSHER_KEY=your-pusher-key
PUSHER_SECRET=your-pusher-secret
PUSHER_CLUSTER=your-pusher-cluster
```

In [Google Auth Platform](https://console.cloud.google.com/auth/clients), add `https://club.spraiandprai.com/api/auth/callback/google` under **Authorized redirect URIs** on the web client. Google requires the entire callback URL to match. Keep separate entries for any other active environments.

### Invitation email

1. [Verify a sending domain in Resend](https://resend.com/docs/dashboard/domains/introduction) and create a sending key for that domain.
2. Set `RESEND_API_KEY` and `INVITE_EMAIL_FROM=invites@club.spraiandprai.com` in Vercel’s production environment. The app adds `HighlightClub` as the sender name. Keep both variables server-side. Invitation links use the HTTPS origin in `NEXTAUTH_URL`.
3. Redeploy to pick up the settings. Leave the key unset on previews and local machines unless deliberately testing delivery. Without a sender, the app still saves invitations in Inbox and offers a link to copy. **Invite a friend** then offers the site link instead of an email field.

New article, discussion and collection invitations automatically email addresses that have no HighlightClub account. The invited reader must sign in with that Google account and accept. Existing readers receive their invites in Inbox. Editing permissions, sharing within an existing group, reopening a link or enabling email later sends no mail.

**Invite a friend** in the profile menu emails an address that has no account a link to the site, without sharing any content. Each reader can email an address once. An existing reader gets neither an email nor an Inbox message. If a limit stops the email or Resend refuses it, the reader can invite that address again. After a timeout, a 5xx or a 409 the email may have been sent, so a repeat sends nothing.

Delivery runs after the database commit. The app retries temporary failures twice using the same [Resend idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). Mail is limited to 30 invitations per sender and five per recipient per UTC hour, across all kinds of invitation. Every friend invitation counts toward the sender’s limit, even when no email is sent. Provider failures and limits leave the Inbox invitation intact. Use runtime logs and the Resend dashboard to check delivery. The sender sees the same confirmation for every address to keep account membership private.

### Production Deployment

Once your environment is configured, click "Deploy" to start the deployment process.

## Pull request checks

Run [`pnpm verify:pr`](README.md#end-to-end-tests) locally before pushing. GitHub Actions is disabled. The Vercel GitHub integration builds each PR preview and deploys production from `master`.

## Database (Neon Postgres)

HighlightClub uses Neon Postgres (project `plain-term-05217999`, branch `production`).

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

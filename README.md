# Knotion

A web highlight and annotation tool with threaded discussions built on the [T3 Stack](https://create.t3.gg/).

## Features

- **Library** at `/dashboard` opens on saved links. Search by title, author, source, tag, collection, passage or comment. Archiving preserves discussions and can be undone.
- **Highlights** at `/dashboard/highlights` pairs each passage with its discussion. Select text with the [Chrome extension](extension/README.md), or open a saved link and use **Add highlight** to paste a passage. Select a phrase inside the pasted text to mark just that part.
- **Inbox** at `/inbox` shows invitations, comments and replies. Desktop previews the first discussion without clearing its unread state. On mobile each conversation opens separately. Draft replies survive navigation within the tab until reload or sign-out.
- **Sharing** is invitation-only. Create a shared collection and use **Manage access** to invite a reader to view or comment. Invitations appear in the recipient’s Knotion Inbox when they sign in with Google. Everyone with access to a link can see its highlights and discussion.

Use the profile menu for collections, tags, the bookmarklet and keyboard shortcuts.

## Development

Requires Node 20 (`.nvmrc`) and pnpm 9. Copy `.env.example` to `.env` and fill in the Pusher and Google OAuth values. Point both database URLs at a local database or a separate Neon development branch. Prisma CLI reads `.env` even when Next.js also has a `.env.local`.

```bash
# Install dependencies
pnpm install

# Apply committed migrations to the development database
pnpm db:migrate

# Start development server
pnpm dev

# Build Chrome extension
pnpm extension:build
```

Run `pnpm check` and `pnpm build` for the web app. With a migrated, disposable local PostgreSQL database, run `NODE_ENV=test pnpm exec tsx --test tests/reading.test.ts` to exercise invitations, privacy, reply routing, archive and Inbox. The test stubs Pusher and skips non-loopback databases.

## Deployment

Knotion is configured for automated deployment to Vercel.

### Vercel Deployment Steps

1. Connect your GitHub repository to a Vercel project
2. Add the following environment variables in your Vercel project settings:
   - `DATABASE_URL` and `DATABASE_URL_UNPOOLED` from Neon (pooled and direct connection strings)
   - `NEXTAUTH_URL="https://your-production-url.vercel.app"`
   - `NEXTAUTH_SECRET="your-secure-nextauth-secret"`  
   - `GOOGLE_CLIENT_ID="your-google-client-id"`
   - `GOOGLE_CLIENT_SECRET="your-google-client-secret"`
   - Pusher credentials if using real-time features

3. Deploy your application to Vercel

GitHub Actions runs lint, type checking, and the web and extension builds. Vercel deploys previews for pull requests and publishes `master` to production.

### Database

Production deployments apply Prisma migrations before building. For a preview, apply migrations to the preview database separately. The reading library migration adds nullable columns so old links stay in Saved and existing highlight ranges remain intact. Older highlights without selected text keep their notes and a link to the original page. See [deployment.md](deployment.md).

## Coding agents

Repo instructions for coding agents live in [CLAUDE.md](CLAUDE.md). `AGENTS.md` (Codex) is a symlink to it, and `GEMINI.md` (Gemini CLI) imports it.

## Technologies

- Next.js 15
- TypeScript
- tRPC
- Tailwind CSS
- NextAuth
- Prisma with Neon Postgres
- shadcn/ui
- Pusher Channels (real-time)
- Chrome Manifest V3 extension

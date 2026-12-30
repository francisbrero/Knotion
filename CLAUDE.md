# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

It is the one instruction file for every coding agent: `AGENTS.md` (Codex) is a symlink to it, and `GEMINI.md` (Gemini CLI) imports it. Edit it here.

## What this is

Knotion is a web highlight and annotation tool: users sign in with Google, save links with tags and collections, and highlight and comment on pages in threaded discussions, shared through collection invitations. It is a T3 app (Next.js 15 App Router, tRPC v11, Prisma on Neon Postgres, NextAuth v4, Tailwind v4, shadcn/ui) plus a Chrome MV3 extension in `extension/`. `prd.md` holds the MVP spec as 10 numbered tasks. Read it before building a feature it already describes.

## Stack

- **Frontend and API**: one Next.js app at the repo root. tRPC is served from `/api/trpc` and NextAuth from `/api/auth`. Vercel's GitHub integration deploys it: every PR gets a preview, and `master` goes to production. There is no separate backend service.
- **Database**: Neon Postgres (project `plain-term-05217999`, branch `production`; `neon.ts` holds the branch policy and `.neon` links the checkout) through Prisma (`prisma/schema.prisma`, migrations in `prisma/migrations/`). The app queries through node-postgres (`@prisma/adapter-pg`, `src/server/db.ts`) on the pooled endpoint `DATABASE_URL`. Prisma Migrate uses the direct endpoint `DATABASE_URL_UNPOOLED` (`directUrl`).
  A migration must run on a non-empty database, and the running code must keep working while a deploy rolls over (add first, remove in a later PR). Production deploys apply migrations before building (`scripts/vercel-build.sh`); preview builds never do.
- **Real-time**: Pusher Channels.
- **Chrome extension**: `extension/`, built separately with esbuild and loaded unpacked.

## Toolchain

- Use **Node 20** (`.nvmrc`; `engines` allows >=20 <25). `metascraper` depends on the native `re2` module, which doesn't compile on Node 25 or newer, and `pnpm install` fails there.
- Use **pnpm 9** (`packageManager: pnpm@9.2.0`). Don't use npm or yarn at the root. `extension/package-lock.json` is legacy: `pnpm extension:build` uses the root `esbuild`, so the extension needs no install of its own.

## Commands

| What | Command |
| --- | --- |
| Install | `pnpm install` (postinstall runs `prisma generate`) |
| Lint | `pnpm lint` |
| Typecheck | `pnpm typecheck` |
| Lint + typecheck | `pnpm check` (run after every change) |
| Database and browser tests | `pnpm test:e2e` |
| Before every push or PR | `pnpm verify:pr` |
| Build | `pnpm build` |
| Run locally | `pnpm dev` (next dev --turbo on :3000) |
| Migration status | `pnpm prisma migrate status` (reads `.env`, not `.env.local`) |
| New migration | `pnpm db:generate` (prisma migrate dev, after editing `schema.prisma`) |
| Reset DB / seed | `pnpm db:reset` / `pnpm prisma db seed` |
| Extension build | `pnpm extension:build` (esbuild -> `extension/dist`) |
| Format | `pnpm format:write` |

CI (`.github/workflows/ci.yml`, on pushes and PRs to `master`) runs `pnpm check`, `pnpm build`, `pnpm extension:build` and `pnpm test:e2e`. `next build` skips lint (`eslint.ignoreDuringBuilds`), so `pnpm check` is the only lint gate. ESLint uses the flat config in `eslint.config.js`, with type-aware rules such as `prefer-nullish-coalescing` and `no-unsafe-*` enforced as errors.

## End-to-end verification

Run `pnpm verify:pr` before every push or PR. It runs lint, type checking and the full suite. On failure, inspect the terminal output and `test-results/*/error-context.md`. Use `pnpm exec playwright show-report` for screenshots and traces. Fix the issue and rerun the full gate after any targeted checks. Report any checks you couldn't run.

Follow [the test setup](README.md#end-to-end-tests) for the PostgreSQL server tools and Linux dependencies. Playwright installs its browsers automatically. The runner migrates a disposable database, runs `tests/reading.test.ts`, builds the app and tests both the web UI and the unpacked extension. Use `tests/e2e/fixtures.ts` to create readers with isolated sessions. Keep browser tests independent of real accounts, local secrets and external services.

## Deploy

| Service | Platform | Production URL | Health path | Deploys from |
| --- | --- | --- | --- | --- |
| web | Vercel (project `knotion`) | https://knotion.vercel.app | /api/health | repo root, `master` |

- Production needs the Vercel project to have Google OAuth credentials and a persistent database before the app works end to end; check the latest production deployment before assuming the URL serves.
- `/api/health` queries the `User` table (no rows read) and answers 200 `{ "ok": true }`, or 503 when the database is unreachable, empty or unmigrated.
- Secrets live in the Vercel dashboard and in a local `.env` (gitignored), never in the repo. Only values safe in a browser go in `NEXT_PUBLIC_` variables.
- The Vercel build is `sh scripts/vercel-build.sh` (`vercel.json`): `prisma migrate deploy` when `VERCEL_ENV=production`, then `pnpm build`. Production needs `DATABASE_URL` and `DATABASE_URL_UNPOOLED` from Neon.

## Environment

- `src/env.js` (t3-env + zod) validates env vars at import time, and `next.config.js` imports it, so a missing var fails `dev`, `lint` and `build`. `SKIP_ENV_VALIDATION=1` bypasses validation, but it also drops the schema defaults, and `src/lib/pusher.ts` then crashes at import. CI instead sets placeholder values (see `ci.yml`). Run local builds the same way.
- When you add a var, update the zod schema and `runtimeEnv` in `src/env.js`, and `.env.example`.
- Pusher vars have no defaults and are required: `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`. The clusters default to `us3`. The browser's key and cluster fall back to `PUSHER_KEY` / `PUSHER_CLUSTER` unless `NEXT_PUBLIC_PUSHER_KEY` / `NEXT_PUBLIC_PUSHER_CLUSTER` are set: the `runtimeEnv` in `src/env.js` resolves the fallback and the `env` block in `next.config.js` inlines it into the client bundle.
- Google OAuth (`src/server/auth.ts`): a gitignored `gcp-oauth.keys.json` at the repo root (`installed` or `web` client) wins when present. Otherwise `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are used. Without either, sign-in uses dummy values and fails.
- Local DB: copy `.env.example` to `.env`, then `neon env pull --file .env` (the `neon` CLI, `npm i -g neon`) writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` into it. Next reads `.env.local` too, but the Prisma CLI reads only `.env`. For work that writes or migrates, use your own Neon branch (`neon checkout <name> --create`), not `production`.

## Architecture

**API (tRPC).** `src/server/api/trpc.ts` builds the context (`db` and `session`) and defines `publicProcedure` and `protectedProcedure`. Both add a timing middleware that **injects a 100–500 ms random delay in dev**. Routers live in `src/server/api/routers/` and must be registered by hand in `src/server/api/root.ts`. They are served at `/api/trpc` with superjson.
- Auth checks are inconsistent. `comment` uses `protectedProcedure`. `links` uses `publicProcedure` and calls `getServerAuthSession()` again in every procedure, checking ownership by hand. New code should use `protectedProcedure` with `ctx.session.user`.
- Use `src/trpc/react.tsx` on the client (`api` hooks, `RouterInputs`/`RouterOutputs`). `src/trpc/server.ts` is a dummy stub with no RSC caller, so server components call Prisma or `createCaller` directly.
- `next.config.js` lists metascraper and `re2` in `serverExternalPackages`, because webpack can't bundle `re2`'s `.node` binary. Do the same for any other native dependency.

**Data model** (`prisma/schema.prisma`, Postgres). Every resource is owner-scoped by `ownerId`. `Link` relates many-to-many to `Tag` and `Collection` through the explicit join models `LinkTag` and `LinkCollection`. `Comment` is threaded through a self-relation (`parentId`) and stores the highlight anchor in `rangeStart`/`rangeEnd`/`rangeSelector`. Sharing goes through `Invitation` (by `inviteeEmail`, role VIEW/COMMENT/EDIT) on a `Collection`. There is no members table, so access means owning the link or holding an accepted invitation to a collection that contains it (`sharedViaAcceptedInvitation` in `routers/comment.ts`). Enum-like fields (`visibility`, `role`, `Notification.type`) are plain strings, a leftover from SQLite.

**Real-time (Pusher).** `src/lib/pusher.ts` exports a server client, a browser client and the channel names: `link-{linkId}` (`new-comment`) and `user-{userId}` (`new-notification`). A comment mutation writes the `Notification` row and triggers Pusher in the same call. `CommentSidebar`, `NotificationBell` and `app/inbox` subscribe.

**Chrome extension** (`extension/`). It is built by `extension/build.js` and excluded from the root `tsconfig`. `extension/dist/` is committed, so rebuild it after you change extension sources. `build.js` overwrites `dist/icons` with 1×1 placeholders.
- `popup.js`: one-click save. It checks `/api/auth/session` with `credentials: 'include'` (it relies on the web app's NextAuth cookie) and then POSTs to `/api/trpc/links.save`.
- `src/contentScript.ts`: on text selection it shows a toolbar and a shadow-DOM comment dialog, stores the selection as XPath ranges in `rangeSelector`, and calls `comment.create` and `links.getByUrl` over raw HTTP.
- Both hardcode `API_BASE_URL = 'http://localhost:3000'`.

**Web UI.** App Router pages live in `src/app/`: `dashboard/` (links, `[linkId]` detail, add, tags, collections, and a bookmarklet that opens `/dashboard/add?url=…`) and `inbox/`. shadcn components go in `src/components/ui` (`components.json`: new-york style; the `~/` alias maps to `src/`). With TanStack Query v5, mutations expose `isPending`, not `isLoading`.

## Conventions

- `REVIEW.md` is the review bar and the list of failures reviewers check every change against. Read it before a non-trivial change.
- New tRPC procedures use `protectedProcedure` and scope every query to the owner, or to an accepted invitation.
- A Prisma schema change ships with its migration. A new env var goes in `src/env.js` (schema and `runtimeEnv`) and `.env.example`.
- After changing extension sources, rebuild and commit `extension/dist/`.

## Bash commands in a worktree

<!-- Keep as is: not a placeholder. The same rule is in the hg plugin's
flows/shared.md, and the plugin's tests keep the copies in step. -->

Claude Code refuses a Bash command in a worktree session when it can't
verify the command stays inside the worktree ("too complex to verify
that it stays inside the worktree. Refusing to run it").
Each refusal costs a turn and a rewrite; HG's weekly reviews counted about
300 a week. Write commands it can verify, even when they are longer:

- **One command per Bash call.** No chains with `&&`, `||` or `;`,
  no loops.
  Independent commands go in parallel calls.
- **No `cd`.** Use `git -C <absolute path>` and absolute paths.
- **No heredocs.** Write the script or text to a file with the Write
  tool, then run or pass the file
  (`python3 <path>`, `gh pr create --body-file <path>`).
- **Literal scratch paths.** Paste the expanded absolute path, never
  `"$CLAUDE_JOB_DIR"/…` or another variable-built path
  in a command.

A shorter command that gets refused costs more than two that run.

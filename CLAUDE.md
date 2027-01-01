# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

It is the one instruction file for every coding agent: `AGENTS.md` (Codex) is a symlink to it, and `GEMINI.md` (Gemini CLI) imports it. Edit it here.

## What this is

HighlightClub (formerly Knotion, still the name of the repo, package and Vercel project) is a web highlight and annotation tool: users sign in with Google, save links with tags and collections, and highlight and comment on pages in threaded discussions, shared by inviting readers to an article or a collection. User-facing copy takes the name from `productName` in `src/lib/brand.ts`. It is a T3 app (Next.js 15 App Router, tRPC v11, Prisma on Neon Postgres, NextAuth v4, Tailwind v4, shadcn/ui) plus a Chrome MV3 extension in `extension/`. `prd.md` is the original MVP spec, kept for history: it predates Postgres, Next.js 15 and article sharing. `README.md` describes current behavior.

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
| API and thread tests alone | `pnpm test` (`tests/*.test.ts`; needs a migrated disposable database, which `pnpm test:e2e` supplies) |
| Before every push or PR | `pnpm verify:pr` |
| Build | `pnpm build` |
| Run locally | `pnpm dev` (next dev --turbo on :3000) |
| Migration status | `pnpm prisma migrate status` (reads `.env`, not `.env.local`) |
| New migration | `pnpm db:generate` (prisma migrate dev, after editing `schema.prisma`) |
| Reset DB / seed | `pnpm db:reset` / `pnpm prisma db seed` |
| Extension build | `pnpm extension:build` (esbuild -> `extension/dist`, for localhost) |
| Extension release ZIP | `pnpm extension:package` (production URL -> `build/highlightclub-chrome.zip`, gitignored) |
| Format | `pnpm format:write` |

GitHub Actions is disabled. Run checks locally. Vercel builds the PR preview. When asked to open a PR, share its link and leave it open for review unless the user also requests a merge.

## End-to-end verification

Run `pnpm verify:pr` before every push or PR. It runs lint, type checking and the full suite. The production build skips lint, so keep `pnpm check` in the local gate. On failure, inspect the terminal output and `test-results/*/error-context.md`. Use `pnpm exec playwright show-report` for screenshots and traces. Fix the issue and rerun the full gate after any targeted checks. Report any checks you couldn't run.

Follow [the test setup](README.md#end-to-end-tests) for the PostgreSQL server tools and Linux dependencies. Playwright installs its browsers automatically. The runner migrates a disposable database, runs `tests/*.test.ts`, builds the app and tests both the web UI and the unpacked extension. Use `tests/e2e/fixtures.ts` to create readers with isolated sessions. Keep browser tests independent of real accounts, local secrets and external services.

## Deploy

| Service | Platform | Production URL | Health path | Deploys from |
| --- | --- | --- | --- | --- |
| web | Vercel (project `knotion`) | https://club.spraiandprai.com | /api/health | repo root, `master` |

- Production needs the Vercel project to have Google OAuth credentials and a persistent database before the app works end to end; check the latest production deployment before assuming the URL serves.
- `/api/health` queries the `User` table (no rows read) and answers 200 `{ "ok": true }`, or 503 when the database is unreachable, empty or unmigrated.
- Secrets live in the Vercel dashboard and in a local `.env` (gitignored), never in the repo. Only values safe in a browser go in `NEXT_PUBLIC_` variables.
- The Vercel build is `sh scripts/vercel-build.sh` (`vercel.json`): `prisma migrate deploy` when `VERCEL_ENV=production`, then `pnpm build`. Production needs `DATABASE_URL` and `DATABASE_URL_UNPOOLED` from Neon.

## Environment

- `src/env.js` validates env vars at import time. Use `SKIP_ENV_VALIDATION=1` only for static checks because it drops schema defaults. The E2E runner supplies its own environment for the production build and runtime tests.
- When you add a var, update the zod schema and `runtimeEnv` in `src/env.js`, and `.env.example`.
- Pusher vars have no defaults and are required: `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`. The clusters default to `us3`. The browser's key and cluster fall back to `PUSHER_KEY` / `PUSHER_CLUSTER` unless `NEXT_PUBLIC_PUSHER_KEY` / `NEXT_PUBLIC_PUSHER_CLUSTER` are set: the `runtimeEnv` in `src/env.js` resolves the fallback and the `env` block in `next.config.js` inlines it into the client bundle.
- Invitation email (Resend) is optional: it sends only when `RESEND_API_KEY` and `INVITE_EMAIL_FROM` are set and `NEXTAUTH_URL` is HTTPS or loopback. Without it, invitations still reach the Inbox. Leave the key unset locally and on previews. See `deployment.md#invitation-email`.
- Google OAuth (`src/server/auth.ts`): a gitignored `gcp-oauth.keys.json` at the repo root (`installed` or `web` client) wins when present. Otherwise `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are used. Without either, sign-in uses dummy values and fails.
- Local DB: copy `.env.example` to `.env`, then `neon env pull --file .env` (the `neon` CLI, `npm i -g neon`) writes `DATABASE_URL` and `DATABASE_URL_UNPOOLED` into it. Next reads `.env.local` too, but the Prisma CLI reads only `.env`. For work that writes or migrates, use your own Neon branch (`neon checkout <name> --create`), not `production`.

## Architecture

**API (tRPC).** `src/server/api/trpc.ts` builds the context (`db` and `session`) and defines `publicProcedure` and `protectedProcedure`. Both add a timing middleware that **injects a 100–500 ms random delay in dev**. Routers live in `src/server/api/routers/` and must be registered by hand in `src/server/api/root.ts`. They are served at `/api/trpc` with superjson.
- Every router uses `protectedProcedure`, which provides the signed-in reader as `ctx.user`. New procedures must too.
- Scope link and comment queries with the shared helpers in `src/server/api/reading.ts`: `accessible(user)` to read, `accessible(user, true)` to comment. Return links to guests through `linkSelect`, which hides the owner's private tags, collections and invitee emails.
- Use `src/trpc/react.tsx` on the client (`api` hooks, `RouterInputs`/`RouterOutputs`). There is no server-side tRPC client, so server components call Prisma or `createCaller` directly.
- `next.config.js` lists metascraper and `re2` in `serverExternalPackages`, because webpack can't bundle `re2`'s `.node` binary. Do the same for any other native dependency.

**Data model** (`prisma/schema.prisma`, Postgres). Every resource is owner-scoped by `ownerId`. `Link` relates many-to-many to `Tag` and `Collection` through the explicit join models `LinkTag` and `LinkCollection`. `Comment` is threaded through a self-relation (`parentId`) and stores the highlight anchor in `rangeStart`/`rangeEnd`/`rangeSelector`. Sharing goes through `LinkInvitation` (one article, role VIEW/COMMENT) and `Invitation` (a `Collection`, role VIEW/COMMENT/EDIT), both matched by `inviteeEmail`. `FriendInvitation` only records that a reader emailed an address an invitation to the app, and grants nothing. There is no members table, so reading a link means owning it, or holding an accepted invitation to it or to a collection that contains it. Commenting also needs a COMMENT or EDIT role. Enum-like fields (`visibility`, `role`, `Notification.type`) are plain strings, a leftover from SQLite.

**Invitations.** `routers/sharing.ts` handles article invitations and `routers/collections.ts` collection ones. `src/server/invitations.ts` updates the Inbox and emails addresses that have no account, after the response is sent. It rate-limits through `InvitationEmailLimit`. `/invite/[id]` is the emailed link. `sharing.inviteFriend` invites to the app itself: all its work runs after the response and every request counts toward the sender’s limit, so neither shows who has an account. Emails must not include article titles, URLs or quotes, and the inviter must not be able to tell whether an address has an account.

**Real-time (Pusher).** Each reader has one private channel, `private-user-{userId}` (`src/lib/channels.ts`), authorized by `/api/pusher/auth`. The server client is in `src/server/events.ts`. Events only tell the client to refetch and never carry content. Comment mutations write `Notification` rows in the transaction, then signal every current reader (`src/server/api/audience.ts`) after it commits. In the browser, `useInboxUpdates` (`src/lib/pusher.ts`) subscribes and invalidates queries, and refreshes every 15 seconds if the subscription is down.

**Chrome extension** (`extension/`). It is built by `extension/build.js` and excluded from the root `tsconfig`. `extension/dist/` is committed, so rebuild it after you change extension sources, or the files they import from `src/lib` (`brand.ts`, `page.ts`, `threads.ts`).
- `build.js` sets `API_BASE_URL` and the manifest's host permissions at build time: `http://localhost:3000` by default, or the URL passed as an argument. Commit the localhost build.
- `src/background.js` (service worker) makes every API call, using the web app's NextAuth cookie. `popup.js` and the content script message it through `src/client.js`.
- `popup.js`: saves the page, optionally to a collection, lists shared discussions on it, tells the tab to open the panel (**Discuss this page**), and shows or hides the marker.
- `src/contentScript.ts`: a shadow-DOM toolbar and discussion panel. `openEditor` writes both highlights and page comments (no range). A draft whose audience changed is refused by the worker or the server, then needs the reader's confirmation. It stores the selection as a serialized DOM range in `rangeSelector` plus the exact text in `quote`, and restores marks as native CSS highlights (`src/range.ts`).
- Matching happens in the browser: the worker syncs `links.fingerprints` every 15 minutes (`chrome.alarms`) and on HighlightClub tab load or hide, and looks a page up only after a local match. Never send a visited URL, or any request caused by visiting an unrelated page, to the app. `src/lib/page.ts` defines which addresses are the same page, for the server and the extension.
- Every worker operation goes through `connect()`, which binds it to the reader whose list is stored: requests carry `x-reader`, `protectedProcedure` rejects a mismatch, and late answers are dropped. `become()` is the only place that changes the reader.
- `src/marker.ts`: the comment marker and how it avoids page controls.

**Web UI.** App Router pages live in `src/app/`: `dashboard/` (library, `[linkId]` detail, add, highlights, tags, collections, and a bookmarklet that opens `/dashboard/add?url=…`), `inbox/`, `invite/[id]`, and the public `(info)/` pages (`/chrome`, `/privacy`, `/support`). Shared components are in `src/app/_components` and styles in `src/styles`. There is no `src/components/ui` at present; `components.json` still configures shadcn to add components there (new-york style). The `~/` alias maps to `src/`. With TanStack Query v5, mutations expose `isPending`, not `isLoading`.

## Conventions

- `REVIEW.md` is the review bar and the list of failures reviewers check every change against. Read it before a non-trivial change.
- New tRPC procedures use `protectedProcedure` and scope every query to the owner, or to an accepted article or collection invitation.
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

# AGENTS.md

Instructions for coding agents working in this repository (Codex, Gemini CLI, Claude Code and others). `CLAUDE.md` and `GEMINI.md` import this file, so edit it here.

## Project

Knotion is a web highlight and annotation tool. It is a T3 app (Next.js 15 App Router, tRPC v11, Prisma on SQLite, NextAuth v4, Tailwind v4, shadcn/ui) plus a Chrome MV3 extension in `extension/`. `prd.md` holds the MVP spec as 10 numbered tasks. Read it before building a feature it already describes.

## Toolchain

- Use **Node 20** (`.nvmrc`; `engines` allows >=20 <25). `metascraper` depends on the native `re2` module, which doesn't compile on Node 25 or newer, and `pnpm install` fails there.
- Use **pnpm 9** (`packageManager: pnpm@9.2.0`). Don't use npm or yarn at the root. `extension/package-lock.json` is legacy: `pnpm extension:build` uses the root `esbuild`, so the extension needs no install of its own.

## Commands

```bash
pnpm install            # postinstall runs `prisma generate`
pnpm dev                # next dev --turbo on :3000
pnpm check              # next lint + tsc --noEmit: run after every change
pnpm build              # production build
pnpm extension:build    # esbuild -> extension/dist (load unpacked in chrome://extensions)
pnpm format:write       # prettier with the tailwind plugin

pnpm db:generate        # prisma migrate dev: create and apply a migration after editing schema.prisma
pnpm db:reset           # reset the DB and re-run migrations
pnpm prisma db seed     # prisma/seed.ts via tsx
pnpm db:studio
```

There is no test suite yet. CI (`.github/workflows/ci.yml`, on pushes and PRs to `master`) runs `pnpm check`, `pnpm build` and `pnpm extension:build`. `next build` skips lint (`eslint.ignoreDuringBuilds`), so `pnpm check` is the only lint gate. ESLint uses the flat config in `eslint.config.js`, with type-aware rules such as `prefer-nullish-coalescing` and `no-unsafe-*` enforced as errors.

## Environment

- `src/env.js` (t3-env + zod) validates env vars at import time, and `next.config.js` imports it, so a missing var fails `dev`, `lint` and `build`. `SKIP_ENV_VALIDATION=1` bypasses validation, but it also drops the schema defaults, and `src/lib/pusher.ts` then crashes at import. CI instead sets placeholder values (see `ci.yml`). Run local builds the same way.
- When you add a var, update the zod schema and `runtimeEnv` in `src/env.js`, and `.env.example`.
- Pusher vars have no defaults and are required: `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`. The clusters default to `us3`. The browser's key and cluster fall back to `PUSHER_KEY` / `PUSHER_CLUSTER` unless `NEXT_PUBLIC_PUSHER_KEY` / `NEXT_PUBLIC_PUSHER_CLUSTER` are set: the `runtimeEnv` in `src/env.js` resolves the fallback and the `env` block in `next.config.js` inlines it into the client bundle.
- Google OAuth (`src/server/auth.ts`): a gitignored `gcp-oauth.keys.json` at the repo root (`installed` or `web` client) wins when present. Otherwise `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` are used. Without either, sign-in uses dummy values and fails.
- Local DB: `DATABASE_URL="file:./db.sqlite"`, which resolves to `prisma/db.sqlite`.

## Architecture

**API (tRPC).** `src/server/api/trpc.ts` builds the context (`db` and `session`) and defines `publicProcedure` and `protectedProcedure`. Both add a timing middleware that **injects a 100–500 ms random delay in dev**. Routers live in `src/server/api/routers/` and must be registered by hand in `src/server/api/root.ts`. They are served at `/api/trpc` with superjson.
- Auth checks are inconsistent. `comment` uses `protectedProcedure`. `links` uses `publicProcedure` and calls `getServerAuthSession()` again in every procedure, checking ownership by hand. New code should use `protectedProcedure` with `ctx.session.user`.
- Use `src/trpc/react.tsx` on the client (`api` hooks, `RouterInputs`/`RouterOutputs`). `src/trpc/server.ts` is a dummy stub with no RSC caller, so server components call Prisma or `createCaller` directly.
- `next.config.js` lists metascraper and `re2` in `serverExternalPackages`, because webpack can't bundle `re2`'s `.node` binary. Do the same for any other native dependency.

**Data model** (`prisma/schema.prisma`, SQLite). Every resource is owner-scoped by `ownerId`. `Link` relates many-to-many to `Tag` and `Collection` through the explicit join models `LinkTag` and `LinkCollection`. `Comment` is threaded through a self-relation (`parentId`) and stores the highlight anchor in `rangeStart`/`rangeEnd`/`rangeSelector`. Sharing goes through `Invitation` (by `inviteeEmail`, role VIEW/COMMENT/EDIT) on a `Collection`. There is no members table, so access means owning the link or holding an accepted invitation to a collection that contains it (`sharedViaAcceptedInvitation` in `routers/comment.ts`). SQLite has no enums, so enum-like fields (`visibility`, `role`, `Notification.type`) are plain strings.

**Real-time (Pusher).** `src/lib/pusher.ts` exports a server client, a browser client and the channel names: `link-{linkId}` (`new-comment`) and `user-{userId}` (`new-notification`). A comment mutation writes the `Notification` row and triggers Pusher in the same call. `CommentSidebar`, `NotificationBell` and `app/inbox` subscribe.

**Chrome extension** (`extension/`). It is built by `extension/build.js` and excluded from the root `tsconfig`. `extension/dist/` is committed, so rebuild it after you change extension sources. `build.js` overwrites `dist/icons` with 1×1 placeholders.
- `popup.js`: one-click save. It checks `/api/auth/session` with `credentials: 'include'` (it relies on the web app's NextAuth cookie) and then POSTs to `/api/trpc/links.save`.
- `src/contentScript.ts`: on text selection it shows a toolbar and a shadow-DOM comment dialog, stores the selection as XPath ranges in `rangeSelector`, and calls `comment.create` and `links.getByUrl` over raw HTTP.
- Both hardcode `API_BASE_URL = 'http://localhost:3000'`.

**Web UI.** App Router pages live in `src/app/`: `dashboard/` (links, `[linkId]` detail, add, tags, collections, and a bookmarklet that opens `/dashboard/add?url=…`) and `inbox/`. shadcn components go in `src/components/ui` (`components.json`: new-york style; the `~/` alias maps to `src/`). With TanStack Query v5, mutations expose `isPending`, not `isLoading`.

## Deployment

The app deploys to Vercel (`vercel.json`, `deployment.md`) with SQLite at `DATABASE_URL=file:/var/data/knotion.db`. The build runs `pnpm prisma generate && pnpm build`. It does not run migrations.

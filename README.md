# HighlightClub

**A book club for the best parts of the web.** Highlight a passage in an article and invite friends to discuss it right there.

[Open HighlightClub](https://club.spraiandprai.com) · [Read together](#read-together) · [Walkthrough](#walkthrough) · [Chrome extension](#chrome-extension) · [Mobile preview](#mobile-preview)

HighlightClub was previously called Knotion. Your library and discussions carry over when you sign in with the same Google account. [Update the Chrome extension](https://club.spraiandprai.com/chrome) to use the new address. The earlier Library walkthrough and mobile preview still show the original name.

## Read together

1. Open a saved article and choose **Share**. To start at a particular passage or reply, use the share button beside that highlight or comment.
2. Enter the reader’s Google email, choose **Can view** or **Can comment**, and optionally add a message. Select **Invite**. Every invitation goes to the reader’s HighlightClub Inbox. When [email delivery is configured](deployment.md#invitation-email), HighlightClub also emails anyone who hasn’t joined yet.
3. The reader signs in with that account and accepts in **Inbox**, from the email or on the copied link. The article appears under **Library → Shared**. An invitation to a highlight or comment opens that exact discussion.
4. Select **Add highlight** or use the [Chrome extension](extension/README.md) to start another thread. Reply below a passage, or use the reply arrow on a specific comment. For readers who already have access, **Send to Inbox** points them to an article, highlight or comment without changing permissions.

**What readers can see.** An invitation covers the whole article, including previous notes, highlights and replies. The owner’s private tags, other articles and private collections stay private. **Copy link** never grants access. Only the owner can invite new readers, change a direct invitation’s permission or remove it. The email leaves out article titles, URLs, excerpts, comments and personal messages. If email is off or missing, send the reader the copied link after inviting them.

**Invite a friend without sharing anything.** Open the profile menu and choose **Invite a friend**. Someone who hasn’t joined gets one email from you with a link to sign in, and starts with their own empty library. Neither of you gains access to the other’s articles, collections or notes. The confirmation is the same for every address, and nothing is sent to someone who already has an account. If email is off, the dialog offers the site link to copy.

**How permissions combine.** Viewers can read discussions. Commenters can also add highlights, write comments and send items to other participants. A reader with both article and collection access keeps any rights granted by either. Review **Collection access** in the Share dialog when removing a direct invitation.

## Walkthrough

[Watch two readers discuss a passage](https://club.spraiandprai.com/highlightclub-sharing.mp4) from the first invitation to a reply in Inbox. The demo uses sample accounts.

The [earlier Library walkthrough](https://club.spraiandprai.com/margins-walkthrough.mp4) shows how to undo an archive, revisit a highlight and reply to a thread in the full-page Inbox.

<a href="https://club.spraiandprai.com/margins-walkthrough.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="design/Margins-library.webp">
    <img src="design/Margins-walkthrough.webp" alt="HighlightClub walkthrough showing the Library, highlighted passages and an Inbox conversation" width="1088">
  </picture>
</a>

## Chrome extension

Save a page from the Chrome toolbar, or select a passage and click **Highlight**. To talk about the whole page, choose **Discuss this page** in the toolbar popup: the first comment saves the page. Check who can read it before you send, and invite someone by email if you like.

Pages you saved or that were shared with you show a small marker with their comments as you browse. Pages are matched on your device against a [synced list of fingerprints](extension/README.md#the-synced-page-list), so unrelated pages are never sent to HighlightClub.

[Chrome setup and web app options](https://club.spraiandprai.com/chrome) · [Download developer ZIP](https://github.com/francisbrero/Knotion/releases/latest/download/highlightclub-chrome.zip) · [Privacy](https://club.spraiandprai.com/privacy) · [Support](https://club.spraiandprai.com/support)

The unpacked build is for local testing with Developer mode and manual updates. Readers can also highlight, share and reply in the web app without installing anything.

[![Two readers discussing a highlighted sentence on the original article in Chrome.](public/chrome-discussion.png)](https://club.spraiandprai.com/highlightclub-sharing.mp4)

## Mobile preview

Open [HighlightClub](https://club.spraiandprai.com) in your phone’s browser. Each Inbox thread opens full screen, with the highlighted passage above the replies.

![Four mobile screens showing the Library, Highlights, the Inbox list and a conversation with a reply field](design/Margins-mobile.png)

## Features

- **Library** at `/dashboard` opens on saved links. Search by title, author, source, tag, collection, passage or comment. Archiving preserves discussions and can be undone.
- **Highlights** at `/dashboard/highlights` pairs each passage with its discussion. Select text with the [Chrome extension](extension/README.md), or open a saved link and use **Add highlight** to paste a passage. Select a phrase inside the pasted text to mark just that part.
- **Inbox** at `/inbox` shows invitations, comments and replies. Desktop previews the first discussion without clearing its unread state. On mobile each conversation opens separately. Draft replies survive navigation within the tab until reload or sign-out.
- **Sharing** is invitation-only. Invite readers to a single article or use **Manage access** on a shared collection to give them access to all its articles.

Use the profile menu for collections, tags, inviting a friend, the bookmarklet and keyboard shortcuts.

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

Each signed-in reader subscribes to a private Pusher channel authorized by `/api/pusher/auth`. Events tell the app to refresh. The server checks access again before returning any content. If the subscription is unavailable, visible tabs refresh every 15 seconds.

### End-to-end tests

Run `pnpm install --frozen-lockfile` with Node 20 and pnpm 9. Install PostgreSQL server tools so `pg_config --bindir` points to a directory containing `initdb` and `pg_ctl`. On Ubuntu, install `postgresql` and `libpq-dev` and run `pnpm exec playwright install-deps` once. Run tests as a non-root user. No running database, `.env`, or provider credentials are needed.

- Run `pnpm verify:pr` locally before every push or PR. It runs lint, type checking and the full suite, including builds of the app and extension.
- `pnpm test:e2e` installs missing browsers, starts and migrates a temporary PostgreSQL database, runs the API and thread tests and builds a production copy of the app. It runs the web flows in Chromium, Firefox and WebKit and loads the unpacked extension in Chromium.
- `pnpm test:e2e --project=chromium sharing.spec.ts` focuses on invitations, permissions, live replies and mobile Inbox behavior. After a failure, read `test-results/*/error-context.md` or run `pnpm exec playwright show-report` for screenshots and traces.

The sign-in tests exercise the NextAuth callback with a local identity provider that signs test tokens. Tests relay Pusher events locally and capture Resend requests in the temporary database. `invitations.spec.ts` follows the captured links through sign-in, acceptance, discussion and revocation. Tests leave the development server and `extension/dist` alone. Google consent, hosted Pusher delivery and real email delivery require separate live verification.

## Deployment

HighlightClub is configured for automated deployment to Vercel.

### Vercel Deployment Steps

1. Connect your GitHub repository to a Vercel project
2. Add the following environment variables in your Vercel project settings:
   - `DATABASE_URL` and `DATABASE_URL_UNPOOLED` from Neon (pooled and direct connection strings)
   - `NEXTAUTH_URL="https://club.spraiandprai.com"`
   - `NEXTAUTH_SECRET="your-secure-nextauth-secret"`  
   - `GOOGLE_CLIENT_ID="your-google-client-id"`
   - `GOOGLE_CLIENT_SECRET="your-google-client-secret"`
   - `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET` and your `PUSHER_CLUSTER` (defaults to `us3`)
   - For automatic invitations to new readers, set `RESEND_API_KEY` and `INVITE_EMAIL_FROM` as described in [Invitation email](deployment.md#invitation-email).

3. Deploy your application to Vercel

GitHub Actions is disabled. Vercel deploys previews for pull requests and publishes `master` to production.

### Database

Production deployments apply Prisma migrations before building. For a preview, apply migrations to the preview database separately. The sharing migrations add `LinkInvitation`, a nullable notification sender, short-lived email counters and `FriendInvitation`. Existing collection invitations and discussions carry over. Update the web app before distributing the matching extension. See [deployment.md](deployment.md).

## Coding agents

Repo instructions for coding agents live in [CLAUDE.md](CLAUDE.md). `AGENTS.md` (Codex) is a symlink to it, and `GEMINI.md` (Gemini CLI) imports it.

## Technologies

HighlightClub uses the [T3 Stack](https://create.t3.gg/).

- Next.js 15
- TypeScript
- tRPC
- Tailwind CSS
- NextAuth
- Prisma with Neon Postgres
- shadcn/ui
- Pusher Channels (real-time)
- Chrome Manifest V3 extension

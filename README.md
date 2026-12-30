# Knotion

Save articles to read later, highlight passages on the web, and discuss them with people you invite.

[Open Knotion](https://knotion.vercel.app) · [Read together](#read-together) · [Walkthrough](#walkthrough) · [Chrome extension](#chrome-extension) · [Mobile preview](#mobile-preview)

## Read together

1. Open a saved article and choose **Share**. To start at a particular passage or reply, use the share button beside that highlight or comment.
2. Enter the reader’s Google email, choose **Can view** or **Can comment**, and optionally add a message. **Invite** delivers it to their Knotion Inbox. Knotion does not send email.
3. The reader signs in with that account and accepts in **Inbox** or on the copied link. The article appears under **Library → Shared**. An invitation to a highlight or comment opens that exact discussion.
4. Select **Add highlight** or use the [Chrome extension](extension/README.md) to start another thread. Reply below a passage, or use the reply arrow on a specific comment. For readers who already have access, **Send to Inbox** points them to an article, highlight or comment without changing permissions.

**What readers can see.** An invitation covers the whole article, including previous notes, highlights and replies. The owner’s private tags, other articles and private collections stay private. **Copy link** never grants access. Only the owner can invite new readers, change a direct invitation’s permission or remove it.

**How permissions combine.** Viewers can read discussions. Commenters can also add highlights, write comments and send items to other participants. A reader with both article and collection access keeps any rights granted by either. Review **Collection access** in the Share dialog when removing a direct invitation.

## Walkthrough

[Watch the 26-second walkthrough](https://knotion.vercel.app/margins-walkthrough.mp4) to see how to undo an archive, revisit a highlight, and reply to a thread in the full-page Inbox.

<a href="https://knotion.vercel.app/margins-walkthrough.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="design/Margins-library.webp">
    <img src="design/Margins-walkthrough.webp" alt="Knotion walkthrough showing the Library, highlighted passages and an Inbox conversation" width="1088">
  </picture>
</a>

## Chrome extension

Save a page from the Chrome toolbar, or select a passage and click **Highlight**. Add a note and check who can see it before you save.

[Download ZIP](https://github.com/francisbrero/Knotion/releases/latest/download/knotion-chrome.zip) · [Installation guide](extension/README.md#install-for-knotionvercelapp)

![The Chrome clipper shows the selected passage, a note field, a collection picker and who can see the highlight.](design/Margins-clipper.png)

## Mobile preview

Open [Knotion](https://knotion.vercel.app) in your phone’s browser. Each Inbox thread opens full screen, with the highlighted passage above the replies.

![Four mobile screens showing the Library, Highlights, the Inbox list and a conversation with a reply field](design/Margins-mobile.png)

## Features

- **Library** at `/dashboard` opens on saved links. Search by title, author, source, tag, collection, passage or comment. Archiving preserves discussions and can be undone.
- **Highlights** at `/dashboard/highlights` pairs each passage with its discussion. Select text with the [Chrome extension](extension/README.md), or open a saved link and use **Add highlight** to paste a passage. Select a phrase inside the pasted text to mark just that part.
- **Inbox** at `/inbox` shows invitations, comments and replies. Desktop previews the first discussion without clearing its unread state. On mobile each conversation opens separately. Draft replies survive navigation within the tab until reload or sign-out.
- **Sharing** is invitation-only. Invite readers to a single article or use **Manage access** on a shared collection to give them access to all its articles.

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

Run `pnpm check` and `pnpm build` for the web app. Run `pnpm test` with the environment variables exported and both database URLs pointing at a migrated, disposable local PostgreSQL database. The integration tests stub Pusher and skip non-loopback databases. They cover invitations, overlapping permissions, revocation, notification privacy, the clipper and the reading library. Thread tests also exercise out-of-order replies.

Each signed-in reader subscribes to a private Pusher channel authorized by `/api/pusher/auth`. Events tell the app to refresh. The server checks access again before returning any content. If the subscription is unavailable, visible tabs refresh every 15 seconds.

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
   - `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET` and your `PUSHER_CLUSTER` (defaults to `us3`)

3. Deploy your application to Vercel

GitHub Actions runs lint, type checking, migrations and tests on disposable Postgres, and both builds. Vercel deploys previews for pull requests and publishes `master` to production.

### Database

Production deployments apply Prisma migrations before building. For a preview, apply migrations to the preview database separately. The sharing migrations add `LinkInvitation` and a nullable notification sender. Existing collection invitations and discussions carry over. Update the web app before distributing the matching extension. See [deployment.md](deployment.md).

## Coding agents

Repo instructions for coding agents live in [CLAUDE.md](CLAUDE.md). `AGENTS.md` (Codex) is a symlink to it, and `GEMINI.md` (Gemini CLI) imports it.

## Technologies

Knotion uses the [T3 Stack](https://create.t3.gg/).

- Next.js 15
- TypeScript
- tRPC
- Tailwind CSS
- NextAuth
- Prisma with Neon Postgres
- shadcn/ui
- Pusher Channels (real-time)
- Chrome Manifest V3 extension

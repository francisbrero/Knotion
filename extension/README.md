# HighlightClub for Chrome

Use the same Chrome profile for the extension and the signed-in HighlightClub web app. The service worker sends the existing session cookie to the configured app origin. There is no separate sign-in token to copy.

[Chrome setup and demo](https://club.spraiandprai.com/chrome) · [Privacy policy](https://club.spraiandprai.com/privacy) · [Support](https://club.spraiandprai.com/support)

## Install or update

This is an unpacked developer build for local testing. Load only code you trust and update it manually. To read together without installing anything, open a saved article on the web and use **Add highlight** and **Share highlight**.

1. Sign in to [HighlightClub](https://club.spraiandprai.com) in Chrome. Use the same Google account you used for Knotion.
2. [Download the Chrome extension](https://github.com/francisbrero/Knotion/releases/latest/download/highlightclub-chrome.zip) and unzip it into a folder you’ll keep. If you already installed the unpacked extension, replace the files in its existing folder to keep your local settings.
3. Open `chrome://extensions` and enable **Developer mode**. For a new install, click **Load unpacked** and select the folder containing `manifest.json`. For an update, click **Reload** on the existing extension. The name should now be **HighlightClub**.
4. Refresh any open articles, select a passage, and click **Highlight**.

[![A HighlightClub discussion attached to a sentence on the original page](../public/chrome-discussion.png)](https://club.spraiandprai.com/highlightclub-sharing.mp4)

## Build for development

Use Node 20 and pnpm 9 at the repository root. The default build connects to the local app on port 3000.

```sh
pnpm install
pnpm extension:build
```

Open `chrome://extensions`, turn on Developer mode, select **Load unpacked**, then choose `extension/dist`. Reload the extension and refresh any already open article tabs after a rebuild. The output includes the icons and the same local typefaces as the web app.

To target another running instance, pass its origin as the build argument. Use HTTPS outside local development.

```sh
pnpm extension:build https://club.spraiandprai.com
```

Rebuild with the default command before committing `extension/dist`.

## Package a release

Run `pnpm extension:package` at the repository root with the `zip` utility installed. This produces `build/highlightclub-chrome.zip` for the production site in a clean staging directory and preserves the local `extension/dist`. Extract and test this ZIP in a separate Chrome profile before uploading the same file to the Chrome Web Store or GitHub Releases.

## On a page

- Click the toolbar icon, optionally choose a collection, and click **Save link**. If the page is already saved, open it in HighlightClub to edit its collections or restore it from the archive.
- Select text on an HTTP or HTTPS page and click **Highlight**. If someone shared the page with you, choose **My library** or their copy. Your library is selected first. Check the audience, optionally add a note and click **Save highlight**. A new personal copy is added to the library automatically.
- Click the toolbar icon and choose **Discuss this page** to comment on the page as a whole. Sending the first comment saves the page to your library, only for you unless you choose a shared collection. Select a phrase while you write to attach it, or **Remove passage** to comment on the page again. On a page with comments the button opens the list of discussions, where **Discuss this page** starts a new one.
- When you comment in your own library, you can enter an email address to invite someone. The invitation is sent after your comment and lets them read and comment on everything on that page once they accept. Use **Share** in HighlightClub for view-only access.
- If who can read a draft changes while you write, it stays open and asks you to confirm before sending.
- After accepting an invitation in HighlightClub, shared marks appear on the article however you reach it. If they don’t show yet, use **Read original** or open the extension toolbar there. Hover to preview a note. Click the mark to see its discussion and reply. When highlights overlap, choose the passage and reader in the panel. View-only discussions have no reply field.
- Use the reply box to discuss the passage, or click **Reply** next to a comment to answer that reader. The open panel refreshes every 15 seconds while the tab is visible. Click a reader’s name to open their comment in HighlightClub, where you can share it.

Chrome restricts extensions on internal browser pages and the Chrome Web Store. The clipper skips text fields and editable content.

## How saved marks work

### Discussions as you browse

On a page you saved, or that was shared with you, a small marker shows the number of comments and how many are unread. Click it, or focus it and press Enter, to list the page's discussions, about the page or a passage. Opening one marks its Inbox messages as read. Drag the marker or use the arrow keys to move it along either edge. It steps aside for links, buttons, fields and embedded widgets, and waits out of sight when both edges are full. Hide it on one site or everywhere from that list, and bring it back from the toolbar popup.

### The synced page list

Pages are matched in your browser, so HighlightClub never learns about the others:

- The extension downloads a list of fingerprints (shortened SHA-256 hashes) of the pages your account can open, with your account identifier. It keeps them in local extension storage, which web pages can't read.
- It compares each page you visit with that list. Opening an unrelated page sends nothing to HighlightClub. Only a match sends the page's address, without tracking parameters, to fetch its discussions. The server checks your access again each time.
- The list is updated every 15 minutes while Chrome is open and online, when Chrome starts, and when you open or leave a HighlightClub tab. Visiting another site never triggers an update. Newly shared and revoked links therefore show up within 15 minutes, and a revoked page shows nothing even before that if you reload it.
- Signing out empties the list. Signing in with a different account replaces it. Both close any open HighlightClub panel, including unsaved drafts.

Two addresses count as the same page when they differ only by common tracking parameters (`utm_*`, `fbclid`, `gclid` and others in `src/lib/page.ts`) or by a section anchor such as `#comments`. Every other parameter, and app routes such as `#/inbox` or `#inbox/123`, count as a different page.

Opening the original from HighlightClub, checking a saved page with the toolbar or editor, and saving a page or highlight add that page right away. The clipper does not cache passages or notes on disk. The marker's position and the sites where you hid it stay in this browser.

Native CSS highlights leave the page structure intact. HighlightClub records the selection and a DOM range. If a page changes, an unambiguous text match can restore the mark even if the original range no longer resolves. Older marks may only have a DOM range.

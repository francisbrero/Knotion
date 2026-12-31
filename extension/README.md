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
- After accepting an invitation in HighlightClub, use **Read original** or open the extension toolbar on the article to see shared marks. Hover to preview a note. Click the mark to see its discussion and reply. When highlights overlap, choose the passage and reader in the panel. View-only discussions have no reply field.
- Use the reply box to discuss the passage, or click **Reply** next to a comment to answer that reader. The open panel refreshes every 15 seconds while the tab is visible. Click a reader’s name to open their comment in HighlightClub, where you can share it.

Chrome restricts extensions on internal browser pages and the Chrome Web Store. The clipper skips text fields and editable content.

## How saved marks work

The extension remembers a fingerprint of a page URL in local extension storage when you open the original from HighlightClub, check a saved page with the toolbar or editor, or save a highlight. Opening an unrelated page doesn't send its address to HighlightClub. Reloading a known page retrieves personal and shared marks available to the signed-in account. The clipper does not cache passages or notes on disk.

Native CSS highlights leave the page structure intact. HighlightClub records the selection and a DOM range. If a page changes, an unambiguous text match can restore the mark even if the original range no longer resolves. Older marks may only have a DOM range.

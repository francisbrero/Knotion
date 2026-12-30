# Knotion for Chrome

Use the same Chrome profile for the extension and the signed-in Knotion web app. The service worker sends the existing session cookie to the configured Knotion origin. There is no separate sign-in token to copy.

## Install for knotion.vercel.app

1. Sign in to [Knotion](https://knotion.vercel.app) in Chrome.
2. [Download the Chrome extension](https://github.com/francisbrero/Knotion/releases/latest/download/knotion-chrome.zip) and unzip it into a folder you’ll keep.
3. Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**. Select the folder containing `manifest.json`.
4. Refresh any open articles, select a passage, and click **Highlight**.

![The Chrome extension showing a selected passage, a private note field and a collection picker](../design/Margins-clipper.png)

## Build for development

Use Node 20 and pnpm 9 at the repository root. The default build connects to the local app on port 3000.

```sh
pnpm install
pnpm extension:build
```

Open `chrome://extensions`, turn on Developer mode, select **Load unpacked**, then choose `extension/dist`. Reload the extension and refresh any already open article tabs after a rebuild. The output includes the icons and the same local typefaces as the web app.

To target another running instance, pass its origin as the build argument. Use HTTPS outside local development.

```sh
pnpm extension:build https://knotion.vercel.app
```

Rebuild with the default command before committing `extension/dist`.

## On a page

- Click the toolbar icon, optionally choose a collection, and click **Save link**. If the page is already saved, open it in Knotion to edit its collections or restore it from the archive.
- Select text on an HTTP or HTTPS page and click **Highlight**. Review who can see the passage, optionally add a note and click **Save highlight**. A new page is added to the library automatically.
- Revisit a highlighted page in the same profile to see saved marks. Hover over a mark to read its note. **View in Knotion** opens the full discussion.

Chrome restricts extensions on internal browser pages and the Chrome Web Store. The clipper skips text fields and editable content.

## How saved marks work

The extension remembers a fingerprint of saved page URLs in local extension storage. Opening an unrelated page doesn't send its address to Knotion. Using the toolbar or opening the highlight editor checks the page in your library. Reloading a known page retrieves its marks from the signed-in account. The clipper does not cache passages or notes on disk.

Native CSS highlights leave the page structure intact. Knotion records the selection and a DOM range. If a page changes, an unambiguous text match can restore the mark even if the original range no longer resolves. Older marks may only have a DOM range.

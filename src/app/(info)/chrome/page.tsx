import Image from "next/image";
import Link from "next/link";
import { Download, Play } from "lucide-react";
import { SaveBookmark } from "../../dashboard/bookmarklet";
import { ExtensionsAddress } from "./ExtensionsAddress";

export const metadata = {
  title: "Chrome extension",
  description:
    "Save passages and discuss highlights on the original page. Download the Chrome developer build or read together directly in HighlightClub.",
};

export default function ChromeGuide() {
  return (
    <div className="chrome-guide">
      <div className="stacked:grid-cols-1 stacked:gap-8 grid grid-cols-[2fr_3fr] items-center gap-[5vw]">
        <div>
          <h1>
            HighlightClub <br />
            for Chrome
          </h1>
          <p className="mb-6 max-w-[38ch] text-[18px] leading-[1.5]">
            Highlight a passage, add a note and follow the conversation right on
            the original page.
          </p>
          <div className="row flex-wrap gap-3">
            <a
              className="primary min-h-11"
              href="https://github.com/francisbrero/Knotion/releases/latest/download/highlightclub-chrome.zip"
            >
              <Download size={17} />
              Download ZIP
            </a>
            <a className="secondary min-h-11" href="/highlightclub-sharing.mp4">
              <Play size={15} />
              Watch demo
            </a>
          </div>
          <p className="text-caption mt-3">
            Desktop Chrome · Developer mode · Manual updates
          </p>
        </div>
        <a
          href="/chrome-discussion.png"
          aria-label="Enlarge the sample discussion"
        >
          <Image
            src="/chrome-discussion.png"
            alt="A discussion attached to a highlighted sentence in an article about park benches"
            width={1280}
            height={800}
            className="border-hair w-full rounded-lg border shadow-[0_8px_28px_#33230b0c]"
            unoptimized
            priority
          />
        </a>
      </div>
      <div className="border-hair stacked:grid-cols-1 mt-14 grid grid-cols-[3fr_2fr] gap-x-[7vw] border-t">
        <section>
          <h2>Install the developer build</h2>
          <p>
            This is an unpacked extension for local testing. Only load code you
            trust. You can{" "}
            <a href="https://github.com/francisbrero/Knotion/tree/master/extension">
              review the source
            </a>{" "}
            before installing.
          </p>
          <ol className="marker:text-accent mt-5 list-decimal space-y-4 pl-5 marker:font-semibold">
            <li>Unzip the download into a folder you’ll keep.</li>
            <li>
              Paste this address into Chrome’s address bar and press Enter.
              <ExtensionsAddress />
            </li>
            <li>
              Turn on <strong>Developer mode</strong>, click{" "}
              <strong>Load unpacked</strong> and select the folder containing{" "}
              <code>manifest.json</code>.
            </li>
            <li>
              <Link href="/">Sign in with Google</Link> in that Chrome profile.
              Refresh an article, select a sentence and choose{" "}
              <strong>Highlight</strong>.
            </li>
          </ol>
          <h2>Already using Knotion or HighlightClub?</h2>
          <p>
            Replace the files in your existing unpacked folder, click{" "}
            <strong>Reload</strong> on the extension and refresh open articles.
            Use the same Google account to keep your library.
          </p>
        </section>
        <section>
          <h2>Read together without installing</h2>
          <p>
            In the <Link href="/dashboard">web app</Link>, open a saved article,
            choose <strong>Add highlight</strong> and paste a passage. Click{" "}
            <strong>Share highlight</strong> to invite a reader. They can accept
            and reply right in their browser.
          </p>
          <p>
            On desktop, drag this button to your bookmarks bar. Click it on an
            article to open a save window with the page address and title.
          </p>
          <div className="mt-4">
            <SaveBookmark />
          </div>
          <h2>What can the extension see?</h2>
          <p>
            It compares each page with a list kept in your browser and sends the
            address to HighlightClub only when you open the extension or the
            page is on that list. Selected text is sent when you save. See{" "}
            <Link href="/privacy">Privacy</Link> for details or{" "}
            <Link href="/support">get help</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}

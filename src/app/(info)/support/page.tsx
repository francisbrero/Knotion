import Link from "next/link";
import { ChromeExtensionLink } from "../../_components/common";

export const metadata = {
  title: "Support",
  description:
    "Get help saving, highlighting and sharing pages with HighlightClub for Chrome.",
};

export default function Support() {
  return (
    <>
      <h1>HighlightClub help</h1>
      <p>Save a page, mark a passage and invite a friend to read with you.</p>
      <h2>Set up Chrome</h2>
      <p>
        <Link href="/">Sign in to HighlightClub</Link> with Google in the same
        Chrome profile you use for reading. The <ChromeExtensionLink /> is
        available as an unpacked build for testing. You can also open any saved
        article in HighlightClub, choose <strong>Add highlight</strong> and
        paste a passage without installing anything.
      </p>
      <h2>Save your first highlight</h2>
      <p>
        Select a sentence on a web page and click <strong>Highlight</strong>.
        Add a note if you like. Check who can see it and choose{" "}
        <strong>Save highlight</strong>. To save the page without a passage,
        click the extension in your toolbar and select{" "}
        <strong>Save link</strong>.
      </p>
      <h2>Start a discussion</h2>
      <p>
        Open a saved article in your <Link href="/dashboard">Library</Link>. Use{" "}
        <strong>Share highlight</strong> beside a passage or the share icon
        beside a comment. Enter a Google address and choose{" "}
        <strong>Can comment</strong> to allow replies. Accepting opens the
        discussion and gives access to the entire article, including older
        notes.
      </p>
      <p>
        Existing readers get an invitation in <Link href="/inbox">Inbox</Link>.
        New readers also get an email. If it’s missing, sign in with the invited
        Google address and check Inbox. The owner can also copy the link from
        Share after inviting you.
      </p>
      <h2>Invite a friend</h2>
      <p>
        Open your profile menu and choose <strong>Invite a friend</strong> to
        email someone a link to join. They start with their own library, and
        neither of you sees the other’s articles. We email only people who
        haven’t joined yet, once for each reader who invites them.
      </p>
      <h2>See discussions as you browse</h2>
      <p>
        With the Chrome extension, pages you saved or that were shared with you
        show a small marker with the number of comments. Click it to read them.
        Drag it or use the arrow keys to move it, and hide it on one site or
        everywhere from its list. Click the extension in your toolbar to show it
        again. New and removed shares can take up to 15 minutes to appear. To
        start a discussion about a whole page, saved or not, click the extension
        in your toolbar and choose <strong>Discuss this page</strong>.
      </p>
      <h2>Missing a highlight?</h2>
      <p>
        Open the article from HighlightClub with <strong>Read original</strong>{" "}
        or click the extension on that page. Check Chrome’s site access setting.
        The extension skips text fields, internal browser pages and the Chrome
        Web Store. If the article has changed, your saved passage is still in{" "}
        <Link href="/dashboard/highlights">Highlights</Link>.
      </p>
      <h2 id="privacy">Private support</h2>
      <p>
        For a privacy question, data access or account deletion,{" "}
        <a href="https://github.com/francisbrero/Knotion/issues/new?title=Private%20contact%20request">
          request a private contact channel
        </a>
        . This initial request is public. Use the suggested title alone and wait
        for a private way to follow up before sharing any details. Never include
        passwords or sign-in codes. See our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
      <h2>Report a problem</h2>
      <p>
        <a href="https://github.com/francisbrero/Knotion/issues/new">
          Open a GitHub issue
        </a>{" "}
        with your Chrome version and steps to reproduce the issue. Reports are
        public. Leave out email addresses, private links and reading data.
      </p>
    </>
  );
}

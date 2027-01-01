import Link from "next/link";

export const metadata = {
  title: "Privacy policy",
  description:
    "How HighlightClub and its Chrome extension handle your account, saved pages, highlights and discussions.",
};

export default function Privacy() {
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="text-caption text-soft">Updated January 1, 2027</p>
      <p>
        HighlightClub lets you save web pages and discuss passages with other
        readers. This policy covers the web app and the HighlightClub Chrome
        extension.
      </p>

      <h2>When you sign in</h2>
      <p>
        Google provides your account identifier, name, email address and profile
        picture. We store your account and sign-in tokens to identify you and
        match invitations to your email. Chrome sends your HighlightClub session
        cookie with requests to the app. The extension does not read your Google
        password.
      </p>

      <h2>While you browse</h2>
      <p>
        The extension runs on regular web pages so it can offer a Highlight
        button when you select text, and show the discussions on pages you saved
        or that were shared with you. Simply selecting text does not send it to
        HighlightClub.
      </p>
      <p>
        To recognize those pages, the extension downloads a list of
        fingerprints, one for each page your account can open, and keeps it in
        this browser with your account identifier. It compares every page you
        visit with that list on your device. Visiting an unrelated page sends
        nothing to HighlightClub. When a page matches, the extension sends its
        address, without common tracking parameters, to load the discussions.
      </p>
      <p>
        The list is updated every 15 minutes while Chrome is running, when
        Chrome starts, and when you open or leave a HighlightClub tab. Pages
        that are no longer shared with you are removed then. Signing out empties
        the list and signing in with another account replaces it. Removing the
        extension deletes it. Sites where you hide the comment marker are
        remembered only in this browser.
      </p>
      <p>
        Opening the toolbar, the highlight editor or{" "}
        <strong>Discuss this page</strong> sends the current page URL to
        HighlightClub to look for your saved copy and shared discussions.
        Opening an original from the app, finding a saved page or saving one
        adds its fingerprint to the list right away. Opening a discussion on the
        page marks its Inbox messages as read. The extension does not send a
        list of the pages you visit.
      </p>
      <p>
        The extension’s panel is part of the page you are reading. A website can
        detect what is typed there, including notes, replies and the email
        address of someone you invite. On a site you don’t trust, write and
        invite from HighlightClub instead.
      </p>

      <h2>What you save and share</h2>
      <p>
        We store saved URLs, titles, page previews, tags, collections,
        highlighted text and its position on the page, notes, replies,
        invitations and Inbox activity. A URL can include private information.
        Check the address and audience before saving. To generate a preview, our
        server may request the page from its publisher. Loading an image can
        also contact the site hosting it.
      </p>
      <p>
        Sharing a highlight gives the invited reader access to the whole saved
        article and its discussion after acceptance. This includes earlier
        notes, names and profile pictures. Sharing a collection covers the
        articles in it. An invited reader can see your invitation message before
        accepting. Copying a link alone does not grant access.
      </p>
      <p>
        Inviting a friend to HighlightClub shares none of your content. If they
        are new, we keep their email address with your account so that we email
        them only once for you.
      </p>

      <h2>Service providers</h2>
      <p>
        Vercel runs the app and Neon stores account and reading data. Google
        handles sign-in. Pusher receives channel identifiers and update signals
        so the app can refresh, without the text of your comments. Resend
        delivers invitations to new readers using their email address, the
        sender’s display name, the invitation type and a link. This includes
        friends you invite without sharing an article. The email leaves out
        articles, notes and personal messages.
      </p>
      <p>
        The extension connects to HighlightClub over HTTPS. Running and
        protecting the service involves technical information such as IP
        addresses, request URLs, timestamps, error logs and temporary email rate
        limits.
      </p>

      <h2>Limited use</h2>
      <p>
        HighlightClub uses and shares extension data only to provide and improve
        the reading features described here, protect the service or meet legal
        obligations, consistent with the{" "}
        <a href="https://developer.chrome.com/docs/webstore/program-policies/policies">
          Chrome Web Store User Data Policy
        </a>{" "}
        and its Limited Use requirements. We do not sell your data, use it for
        advertising or use it to assess creditworthiness. Apart from the readers
        you share with, human access to personal content is limited to support
        with your permission, security investigations or legal obligations.
      </p>

      <h2>Your choices and deletion</h2>
      <p>
        Saved articles and discussions remain in your account until deleted.
        Archiving keeps them. To delete an article you own, open
        <strong> Edit link</strong> and choose <strong>Delete link</strong>.
        Review both article and collection access to remove a reader. A copy
        someone already made outside the app may remain.
      </p>
      <p>
        Removing the extension clears its local page list and leaves your web
        library intact. Backups and service logs can persist temporarily after
        deletion. For account deletion, data access or other privacy questions,
        see <Link href="/support#privacy">private support</Link>.
      </p>
    </>
  );
}

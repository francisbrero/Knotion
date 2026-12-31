"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Page, useReader } from "../../_components/reading-context";
import { Empty } from "../../_components/common";

export function Unavailable() {
  const { user } = useReader();
  return (
    <Page>
      <Empty heading="Invitation unavailable">
        <p>
          This invitation may have been removed or sent to a different Google
          account.
          {user.email && " You’re signed in as " + user.email + "."}
        </p>
        <button
          className="primary"
          onClick={() => void signOut({ callbackUrl: window.location.href })}
        >
          Switch accounts
        </button>
        <Link href="/inbox" className="secondary">
          Go to Inbox
        </Link>
      </Empty>
    </Page>
  );
}

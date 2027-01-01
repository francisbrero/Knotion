"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Folder, LogOut, Tags, UserPlus } from "lucide-react";
import type { Session } from "next-auth";
import { Header } from "./Header";
import {
  ReaderContext,
  type Reader,
  type Overlay,
  useReader,
} from "./reading-context";
import { Avatar, HelpLinks, home, Modal, withQuery } from "./common";
import { InviteFriend } from "./InviteFriend";
import { LinkForm } from "./LinkForm";
import { Bookmarklet } from "../dashboard/bookmarklet";

type Notice = { text: string; undo?: () => void };
export function Workspace({
  user,
  children,
}: {
  user: Session["user"];
  children: ReactNode;
}) {
  const [overlay, open] = useState<Overlay>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const toast = useCallback<Reader["toast"]>(
    (text, undo) => setNotice({ text, undo }),
    [],
  );
  const [drafts] = useState(() => new Map<string, string>());
  const [positions] = useState(() => new Map<string, number>());
  const reader = useMemo(
    () => ({ user, open, toast, drafts, positions }),
    [user, toast, drafts, positions],
  );
  const path = usePathname();
  const standalone = path === "/dashboard/add";
  const router = useRouter();
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(
      () => setNotice(null),
      notice.undo ? 6500 : 3200,
    );
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (standalone) return;
    const keys = (e: KeyboardEvent) => {
      if (
        document.querySelector('[role="dialog"]') ||
        e.defaultPrevented ||
        e.altKey
      )
        return;
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      if (
        e.metaKey || e.ctrlKey ? e.key.toLowerCase() === "k" : e.key === "/"
      ) {
        e.preventDefault();
        open("search");
      } else if (e.key === "n" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        open("save");
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [standalone]);
  const close = () => open(null);
  return (
    <ReaderContext.Provider value={reader}>
      <div className="papers stack h-screen supports-[height:100dvh]:h-dvh">
        {!standalone && <Header />}
        {children}
      </div>
      {overlay === "save" && (
        <Modal name="Save link" close={close}>
          <LinkForm
            close={close}
            onSaved={() => {
              close();
              toast("Link saved");
              router.push(home);
            }}
          />
        </Modal>
      )}
      {overlay === "account" && <Account close={close} />}
      {overlay === "invite" && (
        <Modal name="Invite a friend" close={close}>
          <InviteFriend />
        </Modal>
      )}
      {overlay === "search" && <SearchDialog close={close} />}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(20px+env(safe-area-inset-bottom))] z-14 flex justify-center px-4"
        role="status"
      >
        {notice && (
          <div className="toast">
            {notice.text}
            {notice.undo && (
              <button
                className="min-h-[23px] border-b text-[#ffdfa2]"
                onClick={() => {
                  setNotice(null);
                  notice.undo?.();
                }}
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ReaderContext.Provider>
  );
}

function Account({ close }: { close: () => void }) {
  const { user, open } = useReader();
  return (
    <Modal name="Account" close={close}>
      <div className="profile row border-hair mb-2.5 gap-[13px] border-b pb-[17px] wrap-anywhere">
        <Avatar person={user} size={42} />
        <div>
          <b>{user.name}</b>
          <p>{user.email}</p>
        </div>
      </div>
      <div className="options">
        <Link href="/dashboard/collections" onClick={close}>
          <Folder size={17} />
          Collections
        </Link>
        <Link href="/dashboard/tags" onClick={close}>
          <Tags size={17} />
          Tags
        </Link>
        <button onClick={() => open("invite")}>
          <UserPlus size={17} />
          Invite a friend
        </button>
        <button onClick={() => void signOut({ callbackUrl: "/" })}>
          <LogOut size={17} />
          Sign out
        </button>
      </div>
      <Bookmarklet />
      <details className="shortcuts">
        <summary>Keyboard shortcuts</summary>
        {[
          ["Search", "⌘ K or /"],
          ["Save link", "N"],
          ["Send reply", "⌘ Enter"],
          ["Close", "Esc"],
        ].map(([name, key]) => (
          <p key={key}>
            {name}
            <kbd>{key}</kbd>
          </p>
        ))}
      </details>
      <div className="border-hair mt-3 border-t pt-4">
        <HelpLinks />
      </div>
    </Modal>
  );
}

function SearchDialog({ close }: { close: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  return (
    <Modal name="Search library" close={close}>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          close();
          router.push(withQuery(home, { q: q.trim() }));
        }}
      >
        <input
          type="search"
          autoFocus
          maxLength={250}
          aria-label="Search library"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try a title, tag, passage or comment"
        />
        <div className="actions">
          <Link href={home} onClick={close} className="secondary">
            Clear filters
          </Link>
          <button className="primary">Search</button>
        </div>
      </form>
    </Modal>
  );
}

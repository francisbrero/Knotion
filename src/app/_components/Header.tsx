"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { api } from "~/trpc/react";
import { useInboxUpdates } from "~/lib/pusher";
import { Avatar, Brand, highlights, home } from "./common";
import { useReader } from "./reading-context";

export function SaveButton() {
  const { open } = useReader();
  return (
    <button
      className="primary save"
      onClick={() => open("save")}
      aria-label="Save link"
    >
      <Plus size={18} />
      <span>Save link</span>
    </button>
  );
}

export function Header() {
  const { open, user } = useReader();
  const path = usePathname();
  const current =
    path === "/inbox" ? "/inbox" : path === highlights ? highlights : home;
  const count = api.notifications.count.useQuery(undefined, {
    refetchInterval: 60000,
  });
  const invites = api.collections.incoming.useQuery(undefined, {
    refetchInterval: 60000,
  });
  const articles = api.sharing.incoming.useQuery(undefined, {
    refetchInterval: 60000,
  });
  const unread =
    (count.data?.count ?? 0) +
    (articles.data?.length ?? 0) +
    (invites.data?.filter((i) => !i.acceptedAt).length ?? 0);
  useInboxUpdates(user.id);
  return (
    <header className="bar">
      <a
        href="#reading"
        className="focus:bg-canvas not-focus:sr-only focus:fixed focus:top-2.5 focus:left-2.5 focus:z-2 focus:p-2"
      >
        Skip to content
      </a>
      <Brand />
      <nav aria-label="Main">
        {[
          [home, "Library"],
          [highlights, "Highlights"],
          ["/inbox", "Inbox"],
        ].map(([url, name]) => (
          <Link
            key={name}
            href={url ?? home}
            aria-current={current === url ? "page" : undefined}
          >
            {name}
            {url === "/inbox" && unread > 0 && (
              <span
                className="unread-count bg-active text-accent min-w-[18px] rounded-xl px-[5px] text-center text-[11px] leading-[18px] font-[630]"
                aria-label={`${unread} unread`}
              >
                {unread}
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="tools">
        <button
          aria-label="Search library"
          title="Search library (⌘ K)"
          className="icon text-ink"
          onClick={() => open("search")}
        >
          <Search size={20} />
        </button>
        <SaveButton />
        <button
          className="account rounded-full"
          aria-label="Account and tools"
          title={user.name ?? "Account"}
          onClick={() => open("account")}
        >
          <Avatar person={user} size={33} />
        </button>
      </div>
    </header>
  );
}

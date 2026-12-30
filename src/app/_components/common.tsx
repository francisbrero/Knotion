"use client";
import type { UseInfiniteQueryResult } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpen,
  X,
  UsersRound,
  LockKeyhole,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import type { RouterOutputs } from "~/trpc/react";

export type Article = RouterOutputs["links"]["getById"];
export type Note = RouterOutputs["comment"]["getByLinkId"][number];
type Source = Pick<Article, "url" | "title">;

export const home = "/dashboard";
export const highlights = "/dashboard/highlights";
export function withQuery(
  path: string,
  updates: Record<string, string | null | undefined>,
  current = "",
) {
  const query = new URLSearchParams(current);
  for (const [name, value] of Object.entries(updates)) {
    if (value) query.set(name, value);
    else query.delete(name);
  }
  return query.size ? `${path}?${query}` : path;
}
export const articlePath = (id: string, back: string, focus?: string) =>
  withQuery(`/dashboard/${encodeURIComponent(id)}`, { back, focus });

export function host(item: Source) {
  try {
    return new URL(item.url).hostname.replace(/^www\./, "");
  } catch {
    return "Saved page";
  }
}
export function title(item: Source) {
  return item.title?.trim() && item.title !== "Untitled"
    ? item.title
    : host(item);
}
export function Brand() {
  return (
    <Link className="brand" href={home} aria-label="Knotion home">
      <svg
        className="compact:h-[25px] compact:w-[23px] mt-[-5px] text-[#bd452c]"
        viewBox="0 0 32 32"
        aria-hidden="true"
        fill="currentColor"
        width="25"
        height="28"
      >
        <path d="M2 3.8Q2 2 3.8 2H11v23.3L6.5 30 2 25.3ZM13.2 12.4l9.4-10.3H32L19.8 15.9 32 29.7H21.4l-8.2-9.4Z" />
      </svg>
      Knotion
    </Link>
  );
}
export function Original({
  item,
  label = "Original",
}: {
  item: Source;
  label?: string;
}) {
  if (!/^https?:\/\//i.test(item.url)) return null;
  return (
    <a
      className="out"
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} · ${title(item)} (new tab)`}
    >
      {label}
      <ArrowUpRight size={15} />
    </a>
  );
}
function Picture({
  src,
  children,
  size,
}: {
  src: string | null | undefined;
  children: ReactNode;
  size: number;
}) {
  const [failed, setFailed] = useState("");
  // Remote metadata and profile pictures have no fixed CDN. Never proxy an
  // arbitrary cover URL through Next's image optimizer or send the reading URL.
  if (!src?.startsWith("https://") || failed === src) return <>{children}</>;
  return (
    <Image
      src={src}
      width={size}
      height={size}
      unoptimized
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(src)}
    />
  );
}
export function Cover({
  item,
  variant = "mini",
}: {
  item: Article;
  variant?: "mini" | "large" | "cover";
}) {
  const name = host(item);
  // Consistent artwork for the same source, including pre-migration links.
  const tint =
    Array.from(name).reduce(
      (n, char) => (Math.imul(n, 31) + char.charCodeAt(0)) >>> 0,
      0,
    ) % 9;
  return (
    <span aria-hidden="true" className={`art ${variant} tone-${tint}`}>
      <Picture src={item.imageUrl} size={164}>
        <span>{name[0]?.toUpperCase()}</span>
      </Picture>
    </span>
  );
}
export function Avatar({
  person,
  size = 30,
}: {
  person: { name?: string | null; image?: string | null };
  size?: number;
}) {
  const initials = person.name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="portrait rounded-full bg-[#ece4d3] font-[640] text-[#574c39]"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      <Picture src={person.image} size={size}>
        {initials?.length ? initials : "K"}
      </Picture>
    </span>
  );
}
function relativeTime(date: Date) {
  const minutes = (Date.now() - date.getTime()) / 60_000;
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${Math.floor(minutes)}m ago`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.floor(hours)}h ago`;
  const days = hours / 24;
  if (days < 7) return `${Math.floor(days)}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks <= 8) return `${weeks}w ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export function When({ date }: { date: Date }) {
  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString()}>
      {relativeTime(date)}
    </time>
  );
}
export function isShared(c: {
  visibility: string;
  _count: { invitations: number };
}) {
  return c.visibility === "SHARED" || c._count.invitations > 0;
}
export function sharedWith(link: Article) {
  return link.collections.filter(({ collection }) => isShared(collection));
}
export function Audience({ link }: { link: Article }) {
  const shared = sharedWith(link);
  return (
    <span className="audience">
      {shared.length ? (
        <>
          <UsersRound size={14} />
          Shared with{" "}
          {shared.map(({ collection }) => collection.name).join(", ")}
        </>
      ) : (
        <>
          <LockKeyhole size={14} />
          Only you
        </>
      )}
    </span>
  );
}
export function Modal({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-[#18161152] backdrop-blur-[3px]" />
        <Dialog.Content className="sheet" aria-describedby={undefined}>
          <div className="sheet-head row mb-[18px] justify-between gap-2.5">
            <Dialog.Title>{name}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="icon -mr-1.5">
              <X size={19} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Empty({
  heading,
  children,
}: {
  heading: string;
  children?: ReactNode;
}) {
  return (
    <section className="empty">
      <BookOpen size={29} />
      <h2>{heading}</h2>
      {children}
    </section>
  );
}
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="loading" role="status">
      {label}
    </p>
  );
}
export function LoadMore({
  feed,
  label = "Load more",
}: {
  feed: UseInfiniteQueryResult<unknown, unknown>;
  label?: string;
}) {
  if (!feed.hasNextPage) return null;
  return (
    <div className="more">
      <button
        className="secondary"
        disabled={feed.isFetchingNextPage}
        onClick={() => void feed.fetchNextPage()}
      >
        {feed.isFetchingNextPage ? "Loading…" : label}
      </button>
    </div>
  );
}
export function Failure({
  retry,
  children,
}: {
  retry: () => void;
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="failure">
      <p>{children ?? "Couldn’t load this page."}</p>
      <button className="secondary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}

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
import { audienceLabel, isShared } from "~/lib/article";
import { brandIcon, productName } from "~/lib/brand";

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
export function Brand({ href = home }: { href?: string }) {
  return (
    <Link className="brand" href={href} aria-label={`${productName} home`}>
      <Image
        src={brandIcon}
        alt=""
        width={29}
        height={29}
        unoptimized
        className="mt-[-4px] size-[1em] shrink-0"
      />
      {productName}
    </Link>
  );
}
export function HelpLinks() {
  return (
    <nav
      aria-label="Help"
      className="row text-caption text-mid gap-5 font-medium"
    >
      <Link href="/chrome" className="hover:underline">
        Chrome extension
      </Link>
      <Link href="/privacy" className="hover:underline">
        Privacy
      </Link>
      <Link href="/support" className="hover:underline">
        Support
      </Link>
    </nav>
  );
}
export function ChromeExtensionLink() {
  return (
    <a
      className="text-accent underline underline-offset-2"
      href="/chrome"
      target="_blank"
      rel="noopener noreferrer"
    >
      {productName} Chrome extension
    </a>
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
      data-knotion-original=""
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
        {initials?.length ? initials : productName[0]}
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
export function Audience({
  link,
  startedPrivate = false,
}: {
  link: Article;
  startedPrivate?: boolean;
}) {
  if (startedPrivate && isShared(link))
    return (
      <label className="audience review-audience">
        <input type="checkbox" required />
        This article is now shared. Allow invited readers to see this draft.
      </label>
    );
  return (
    <span className="audience">
      {isShared(link) ? <UsersRound size={14} /> : <LockKeyhole size={14} />}
      {audienceLabel(link)}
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

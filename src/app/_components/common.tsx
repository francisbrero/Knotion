"use client";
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

export type Article = RouterOutputs["links"]["getById"];
export type Note = RouterOutputs["comment"]["getByLinkId"][number];
type Source = Pick<Article, "url" | "title">;

export const home = "/dashboard";
export const highlights = "/dashboard/highlights";
export const articlePath = (id: string, back: string, focus?: string) =>
  `/dashboard/${encodeURIComponent(id)}?${new URLSearchParams({ back, ...(focus && { focus }) })}`;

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
      className="portrait"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      <Picture src={person.image} size={size}>
        {initials?.length ? initials : "K"}
      </Picture>
    </span>
  );
}
export function When({ date }: { date: Date }) {
  const elapsed = Math.max(0, Date.now() - date.getTime());
  const unit =
    elapsed < 3600000
      ? "m"
      : elapsed < 86400000
        ? "h"
        : elapsed < 604800000
          ? "d"
          : "w";
  const n = Math.floor(
    elapsed / { m: 60000, h: 3600000, d: 86400000, w: 604800000 }[unit],
  );
  const exact = date.toLocaleString();
  return (
    <time dateTime={date.toISOString()} title={exact}>
      {n < 1
        ? "Just now"
        : unit === "w" && n > 8
          ? date.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : `${n}${unit} ago`}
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
        <Dialog.Overlay className="veil" />
        <Dialog.Content className="sheet" aria-describedby={undefined}>
          <div className="sheet-head">
            <Dialog.Title>{name}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="icon">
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

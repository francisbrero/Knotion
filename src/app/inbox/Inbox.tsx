"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isToday } from "date-fns";
import { ArrowLeft, CheckCheck, Mail, MailOpen } from "lucide-react";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  articlePath,
  Avatar,
  Cover,
  Failure,
  host,
  Loading,
  Original,
  title,
  When,
} from "../_components/common";
import {
  conversations,
  Discussion,
  isPassage,
  Passage,
} from "../_components/Discussion";
import { useReader, useReadingPosition } from "../_components/reading-context";
import { ArticleInvitation } from "../_components/Share";

type Message = RouterOutputs["notifications"]["list"]["notifications"][number];
type Incoming = RouterOutputs["collections"]["incoming"];
const mobile = "(max-width: 780px)";
function subscribe(fn: () => void) {
  const view = window.matchMedia(mobile);
  view.addEventListener("change", fn);
  return () => view.removeEventListener("change", fn);
}
const url = (unread: boolean, id?: string) => {
  const query = new URLSearchParams({
    ...(unread && { unread: "1" }),
    ...(id && { thread: id }),
  }).toString();
  return query ? "/inbox?" + query : "/inbox";
};

export default function Inbox() {
  const params = useSearchParams();
  const selected = params.get("thread") ?? "";
  const unreadOnly = params.get("unread") === "1";
  const compact = useSyncExternalStore(
    subscribe,
    () => matchMedia(mobile).matches,
    () => true,
  );
  const listUrl = url(unreadOnly);
  const router = useRouter();
  const { toast } = useReader();
  const utils = api.useUtils();
  const list = api.notifications.list.useInfiniteQuery(
    {
      onlyUnread: unreadOnly,
      limit: 24,
    },
    { getNextPageParam: (page) => page.nextCursor },
  );
  const incoming = api.collections.incoming.useQuery();
  const articles = api.sharing.incoming.useQuery();
  const pending = incoming.data?.filter((i) => !i.acceptedAt) ?? [];
  const invitations = pending.length + (articles.data?.length ?? 0);
  const unread = api.notifications.count.useQuery().data?.count ?? 0;
  const messages = list.data?.pages.flatMap((page) => page.notifications) ?? [];
  // New activity can reorder the list while the reader is typing in the
  // desktop preview. Keep the open conversation without marking it read.
  const [preview, setPreview] = useState("");
  const chosen = selected
    ? messages.find((n) => n.id === selected)
    : compact
      ? undefined
      : (messages.find((n) => n.id === preview) ?? messages[0]);
  const previewId = !selected ? chosen?.id : undefined;
  useEffect(() => setPreview(previewId ?? ""), [previewId]);
  const lookup = api.notifications.get.useQuery(
    { id: selected },
    { enabled: !!selected && !chosen, retry: false },
  );
  const active =
    chosen ?? (selected && !lookup.isError ? lookup.data : undefined);
  const linkId = active?.comment?.link.id ?? active?.article?.id;
  // Keep a selected thread visible after reading it clears its unread dot.
  // The filter stays unchanged, preserving previously loaded pages.
  if (!chosen && active) {
    messages.push(active);
    messages.sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime() ||
        b.id.localeCompare(a.id),
    );
  }
  const main = useReadingPosition<HTMLElement>(
    compact && selected ? url(unreadOnly, selected) : listUrl,
    !list.isLoading,
  );
  const column = useReadingPosition<HTMLElement>(
    listUrl + ":messages",
    !list.isLoading,
  );
  const refresh = () => utils.notifications.invalidate();
  const update = api.notifications.markAsRead.useMutation({
    onSuccess: refresh,
    onError: () => toast("Couldn’t update this message."),
  });
  const all = api.notifications.markAllAsRead.useMutation({
    async onSuccess({ ids }) {
      await refresh();
      if (unreadOnly && selected) router.replace(listUrl, { scroll: false });
      toast("All messages marked as read", () => {
        void utils.client.notifications.restoreUnread
          .mutate({ ids })
          .then(refresh)
          .catch(() => toast("Couldn’t undo that change."));
      });
    },
    onError: () => toast("Couldn’t mark all as read."),
  });
  const mark = update.mutate;
  const lastOpened = useRef("");
  useEffect(() => {
    if (!selected) {
      lastOpened.current = "";
      return;
    }
    if (!active || lastOpened.current === selected) return;
    lastOpened.current = selected;
    if (!active.isRead) mark({ id: selected, isRead: true });
    if (!compact)
      column.current
        ?.querySelector('[aria-current="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [active, mark, selected, compact, column]);
  useEffect(() => {
    if (!selected) return;
    const back = (e: KeyboardEvent) => {
      if (
        !e.defaultPrevented &&
        e.key === "Escape" &&
        !document.querySelector('[role="dialog"]')
      )
        router.replace(listUrl, { scroll: false });
    };
    document.addEventListener("keydown", back);
    return () => document.removeEventListener("keydown", back);
  }, [listUrl, router, selected]);

  const group = (heading: string, items: Message[]) =>
    items.length > 0 && (
      <section className="mail-group">
        <h2>{heading}</h2>
        <ul>
          {items.map((n) => {
            const c = n.comment;
            const shared =
              n.type === "DISCUSSION_SHARED" || n.type === "ARTICLE_SHARED";
            const actor = shared ? n.sender : c?.author;
            const source = c?.link ?? n.article;
            const current = active?.id === n.id;
            return (
              <li key={n.id}>
                <Link
                  className={`mail-open ${n.isRead ? "seen" : ""}`}
                  aria-current={current ? "true" : undefined}
                  href={url(unreadOnly, n.id)}
                  replace={!!selected}
                  scroll={false}
                  onClick={() => {
                    utils.notifications.get.setData({ id: n.id }, n);
                    if (n.id === selected && !n.isRead) mark({ id: n.id });
                  }}
                  onKeyDown={(e) => {
                    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
                    e.preventDefault();
                    const buttons = Array.from(
                      column.current?.querySelectorAll<HTMLAnchorElement>(
                        ".mail-open",
                      ) ?? [],
                    );
                    const next =
                      buttons[
                        buttons.indexOf(e.currentTarget) +
                          (e.key === "ArrowDown" ? 1 : -1)
                      ];
                    next?.focus();
                    if (!compact) next?.click();
                  }}
                >
                  {actor ? (
                    <Avatar person={actor} size={33} />
                  ) : (
                    <Mail size={24} />
                  )}
                  <span className="mail-text">
                    <span className="mail-by">
                      <strong>{actor?.name ?? "Knotion"}</strong>
                      {source &&
                        (shared
                          ? "shared"
                          : c?.quote
                            ? "highlighted"
                            : n.type === "COMMENT_REPLY"
                              ? "replied"
                              : "commented")}
                      <span className="mail-time">
                        <When date={n.createdAt} />
                        {!n.isRead && <span className="sr-only">Unread</span>}
                      </span>
                    </span>
                    <span className="subject">
                      {source ? title(source) : "Discussion unavailable"}
                    </span>
                    <span className="snippet">
                      {n.article
                        ? (n.article.description ?? host(n.article))
                        : c
                          ? c.text || c.quote
                          : "The link was removed or access changed."}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );

  const back = (
    <Link
      className="back-paper"
      href={listUrl}
      scroll={false}
      replace
      aria-label="Back to Inbox"
    >
      <ArrowLeft size={17} />
      Inbox
    </Link>
  );
  const toggle = active && (
    <button
      className="mail-state"
      disabled={update.isPending}
      onClick={() => mark({ id: active.id, isRead: !active.isRead })}
    >
      {active.isRead ? (
        <>
          <Mail size={16} />
          Mark unread
        </>
      ) : (
        <>
          <MailOpen size={16} />
          Mark as read
        </>
      )}
    </button>
  );
  const opened = compact && !!selected;
  const showList = messages.length > 0 || invitations > 0 || !!selected;
  return (
    <main
      className={`page mailbox ${opened ? "opened" : ""}`}
      ref={main}
      tabIndex={-1}
      id="reading"
    >
      <div className="paper-width">
        <div className="paper-head">
          <h1>Inbox</h1>
          <nav className="paper-tabs" aria-label="Inbox filter">
            <Link
              href="/inbox"
              aria-current={!unreadOnly ? "page" : undefined}
              scroll={false}
            >
              All
            </Link>
            <Link
              href={url(true)}
              aria-current={unreadOnly ? "page" : undefined}
              scroll={false}
            >
              Unread
              {unread + invitations > 0 && <span>{unread + invitations}</span>}
            </Link>
          </nav>
          {unread > 0 && (
            <button
              className="read-all"
              onClick={() => all.mutate()}
              disabled={all.isPending}
            >
              <CheckCheck size={18} />
              Mark all as read
            </button>
          )}
        </div>
        {list.isError && !list.data ? (
          <Failure retry={() => void list.refetch()} />
        ) : !showList ? (
          list.isLoading || articles.isLoading || incoming.isLoading ? (
            <Loading label="Loading Inbox…" />
          ) : (
            <div className="empty">
              <CheckCheck size={32} />
              <h2>You’re all caught up</h2>
              <p>Invitations, highlights and replies will appear here.</p>
              {unreadOnly && (
                <Link href="/inbox" className="secondary">
                  View all messages
                </Link>
              )}
            </div>
          )
        ) : (
          <div className="mail-columns">
            <aside ref={column} className="messages" aria-label="Conversations">
              {!!articles.data?.length && (
                <section className="mail-group">
                  <h2>Article invitations</h2>
                  {articles.data.map((item) => (
                    <ArticleInvitation item={item} key={item.id} />
                  ))}
                </section>
              )}
              {!!pending.length && <Invitations items={pending} />}
              {group(
                "Today",
                messages.filter((n) => isToday(n.createdAt)),
              )}
              {group(
                "Earlier",
                messages.filter((n) => !isToday(n.createdAt)),
              )}
              {list.hasNextPage && (
                <div className="more">
                  <button
                    className="secondary"
                    onClick={() => void list.fetchNextPage()}
                    disabled={list.isFetchingNextPage}
                  >
                    {list.isFetchingNextPage ? "Loading…" : "Load more"}
                  </button>
                </div>
              )}
            </aside>
            {(!!active || !!selected) && (
              <article className="mail-detail" key={active?.id ?? selected}>
                {compact && (
                  <div className="back-row">
                    {back}
                    {toggle}
                  </div>
                )}
                {active && linkId ? (
                  <MailThread
                    linkId={linkId}
                    target={active.comment?.id}
                    sender={active.sender}
                    back={url(unreadOnly, active.id)}
                    toggle={compact ? null : toggle}
                    compact={compact}
                    markRead={() => {
                      if (!active.isRead) mark({ id: active.id });
                    }}
                  />
                ) : !active && lookup.isLoading ? (
                  <Loading />
                ) : (
                  <div className="empty">
                    <h2>Discussion unavailable</h2>
                    <p>The link was removed or access changed.</p>
                    {!compact && toggle}
                  </div>
                )}
              </article>
            )}
            {!active && !selected && !compact && (
              <div className="empty">
                <h2>Read together</h2>
                <p>
                  Accept an invitation to open a shared article or collection.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function MailThread({
  linkId,
  target,
  sender,
  back,
  toggle,
  compact,
  markRead,
}: {
  linkId: string;
  target?: string;
  sender: Message["sender"];
  back: string;
  toggle: React.ReactNode;
  compact: boolean;
  markRead: () => void;
}) {
  const record = api.links.getById.useQuery({ id: linkId }, { retry: false });
  const notes = api.comment.getByLinkId.useQuery({ linkId }, { retry: false });
  const { positions } = useReader();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const item = record.data;
  const groups = conversations(notes.data ?? []);
  const group = groups.find(
    (g) => g.root.id === target || g.replies.some((n) => n.id === target),
  );
  const ready = !!item && (target ? !!group : notes.isSuccess);
  useEffect(() => {
    if (!ready) return;
    const el = titleRef.current?.closest<HTMLElement>(".mail-detail");
    if (!el) return;
    const key = "thread:" + (target ?? linkId);
    const scroller = compact ? (document.getElementById("reading") ?? el) : el;
    const previous = positions.get(key);
    if (previous !== undefined) scroller.scrollTop = previous;
    else el.querySelector(".target")?.scrollIntoView({ block: "nearest" });
    const remember = () => positions.set(key, scroller.scrollTop);
    scroller.addEventListener("scroll", remember);
    return () => scroller.removeEventListener("scroll", remember);
  }, [ready, target, linkId, positions, compact]);
  if (notes.isLoading || record.isLoading)
    return <Loading label="Loading discussion…" />;
  if (!item || (!group && target) || notes.isError || record.isError)
    return (
      <Failure
        retry={() => {
          void record.refetch();
          void notes.refetch();
        }}
      >
        This discussion couldn’t be loaded.
      </Failure>
    );
  const Heading = compact ? "h1" : "h2";
  const passages = groups.filter(({ root }) => isPassage(root));
  return (
    <>
      {sender && (
        <div className="shared-by forwarded">
          <Avatar person={sender} size={24} />
          {sender.name ?? "A reader"} shared this{" "}
          {target ? "discussion" : "article"} with you
        </div>
      )}
      <div className="mail-source">
        <Cover item={item} />
        <div>
          <Heading ref={titleRef}>
            <Link
              href={articlePath(item.id, back, target)}
              onClick={markRead}
              scroll={false}
            >
              {title(item)}
            </Link>
          </Heading>
          <p>{item.author ?? host(item)}</p>
        </div>
        <Original item={item} />
      </div>
      {!group && (
        <div className="mail-article">
          {item.description && <p>{item.description}</p>}
          {passages.slice(0, 3).map(({ root }) => (
            <Link
              key={root.id}
              className="mail-passage"
              href={articlePath(item.id, back, root.id)}
              onClick={markRead}
            >
              {root.quote
                ? "“" + root.quote + "”"
                : root.text || "Saved highlight"}
            </Link>
          ))}
          <Link
            className="secondary"
            href={articlePath(item.id, back)}
            onClick={markRead}
          >
            Open article
            {passages.length > 0 &&
              " · " +
                passages.length +
                (passages.length === 1 ? " highlight" : " highlights")}
          </Link>
        </div>
      )}
      {group && isPassage(group.root) && (
        <Passage entry={group.root} link={item} preview />
      )}
      <Discussion
        link={item}
        groups={group ? [group] : groups.filter(({ root }) => !isPassage(root))}
        target={target}
        heading={group ? "Discussion" : "Article discussion"}
        action={toggle}
        onSent={markRead}
      />
    </>
  );
}

function Invitations({ items }: { items: Incoming }) {
  const utils = api.useUtils();
  const { toast } = useReader();
  const router = useRouter();
  const response = api.collections.respond.useMutation({
    async onSuccess(_, input) {
      await Promise.all([
        utils.collections.incoming.invalidate(),
        utils.links.invalidate(),
        utils.comment.highlights.invalidate(),
      ]);
      const item = items.find((n) => n.id === input.id);
      if (input.accept && item)
        router.push(
          "/dashboard?view=shared&collection=" +
            encodeURIComponent(item.collection.id),
        );
      else toast("Invitation declined");
    },
    onError: () => toast("Invitation no longer available."),
  });
  return (
    <section className="mail-group">
      <h2>Collection invitations</h2>
      {items.map((n) => (
        <div className="invitation" key={n.id}>
          <p>
            <b>{n.collection.owner.name ?? "A reader"}</b> invited you to{" "}
            {n.role === "VIEW" ? "view" : "discuss"} <b>{n.collection.name}</b>.
          </p>
          <div className="actions">
            <button
              className="secondary"
              disabled={response.isPending}
              onClick={() => response.mutate({ id: n.id, accept: false })}
            >
              Decline
            </button>
            <button
              className="primary"
              disabled={response.isPending}
              onClick={() => response.mutate({ id: n.id, accept: true })}
            >
              Accept
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

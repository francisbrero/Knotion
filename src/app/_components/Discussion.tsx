"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Reply, X } from "lucide-react";
import { api } from "~/trpc/react";
import { canComment, isShared } from "~/lib/article";
import { conversations } from "~/lib/threads";
import { Share } from "./Share";
import {
  type Article,
  type Note,
  Avatar,
  When,
  Audience,
  Original,
} from "./common";
import { useReader } from "./reading-context";

export { conversations };

export type Entry = Pick<
  Note,
  "id" | "author" | "linkId" | "quote" | "parentId" | "createdAt" | "text"
> &
  Partial<Pick<Note, "rangeSelector" | "rangeStart" | "rangeEnd">>;
export type Conversation = { root: Entry; replies: Entry[] };

export function useDiscussion(linkId: string) {
  const record = api.links.open.useQuery(
    { id: linkId },
    { retry: false, refetchOnWindowFocus: "always" },
  );
  const notes = api.comment.getByLinkId.useQuery(
    { linkId },
    {
      retry: false,
      enabled: !!record.data,
      refetchOnWindowFocus: "always",
    },
  );
  return { record, notes, groups: conversations(notes.data ?? []) };
}

export const containsNote =
  (id?: string | null) =>
  ({ root, replies }: Conversation) =>
    root.id === id || replies.some((note) => note.id === id);

export const isPassage = (entry: Entry) =>
  !!entry.quote || !!entry.rangeSelector;
export function Passage({
  entry,
  link,
  preview = false,
}: {
  entry: Entry;
  link: Article;
  preview?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const { user } = useReader();
  const { quote, rangeStart, rangeEnd } = entry;
  const limited =
    !!quote &&
    !entry.rangeSelector &&
    rangeStart != null &&
    rangeEnd != null &&
    rangeStart >= 0 &&
    rangeEnd > rangeStart &&
    rangeEnd <= quote.length;
  const start = limited ? rangeStart : 0;
  const end = limited ? rangeEnd : (quote?.length ?? 0);
  const byline = (
    <div className="passage-by">
      <Avatar person={entry.author} size={23} />
      <span>
        Highlighted by{" "}
        {entry.author.id === user.id
          ? "you"
          : (entry.author.name ?? "a reader")}
      </span>
      <When date={entry.createdAt} />
      <Share
        link={link}
        focus={{
          id: entry.id,
          kind: "highlight",
          excerpt: quote?.slice(start, end) ?? entry.text,
        }}
      />
    </div>
  );
  if (!quote)
    return (
      <>
        {byline}
        <div className="text-soft my-4 leading-[1.5]">
          This highlight was saved before Knotion kept the selected words.{" "}
          <Original item={link} label="Open the page" />
        </div>
      </>
    );
  // Keep the selected words in view when previewing a longer excerpt.
  const previewLength = 240;
  const long = preview && quote.length > previewLength + 20;
  const short = long && !expanded;
  const from = short
    ? Math.max(0, Math.min(start - 60, quote.length - previewLength))
    : 0;
  const to = short ? from + previewLength : quote.length;
  return (
    <>
      {byline}
      <blockquote>
        “{from > 0 && "…"}
        {quote.slice(from, start)}
        <mark>{quote.slice(start, Math.min(end, to))}</mark>
        {quote.slice(end, to)}
        {to < quote.length && "…"}”
      </blockquote>
      {long && (
        <button
          className="inline-reply -mt-2 mb-3 ml-0"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Show full passage"}
        </button>
      )}
    </>
  );
}

export function Discussion({
  link,
  groups,
  margin = false,
  target,
  onSent,
  heading,
  action,
}: {
  link: Article;
  groups: Conversation[];
  margin?: boolean;
  target?: string;
  onSent?: () => void;
  heading?: string;
  action?: React.ReactNode;
}) {
  const { user, drafts } = useReader();
  const first = groups[0]?.root;
  const anchored = first && (margin || isPassage(first));
  const selected = target && groups.find(containsNote(target));
  const key =
    link.id +
    ":" +
    (anchored ? first.id : selected ? selected.root.id : "notes");
  const draft = drafts.get(key);
  const privateKey = "private:" + key;
  // A targeted link can suggest a reply, but cancelling it must return to
  // the passage or article. Never retarget a draft when a live update lands.
  const replyKey = "reply:" + key;
  const [reply, setReply] = useState<string | undefined>(() =>
    draft
      ? drafts.get(replyKey)
      : anchored && target === first.id
        ? undefined
        : target,
  );
  const [open, setOpen] = useState(!margin || !!draft);
  const [value, setValue] = useState(draft ?? "");
  const field = useRef<HTMLTextAreaElement>(null);
  const write = canComment(link, user.id);
  const shared = isShared(link);
  const utils = api.useUtils();
  const messages = groups.flatMap((group) => [group.root, ...group.replies]);
  const shown = messages.filter((m) => m.text.trim());
  const byId = new Map(shown.map((n) => [n.id, n]));
  const parent = byId.get(reply ?? "") ?? (anchored ? first : undefined);
  const create = api.comment.create.useMutation({
    onError(error) {
      if (error.data?.code === "CONFLICT") {
        void utils.links.invalidate();
        void utils.comment.highlights.invalidate();
      }
    },
    async onSuccess() {
      drafts.delete(key);
      drafts.delete(privateKey);
      drafts.delete(replyKey);
      setValue("");
      setReply(undefined);
      onSent?.();
      await Promise.all([
        utils.comment.getByLinkId.invalidate({ linkId: link.id }),
        utils.comment.highlights.invalidate(),
        utils.links.library.invalidate(),
        utils.links.open.invalidate({ id: link.id }),
      ]);
      if (margin) setOpen(false);
      else field.current?.closest("form")?.scrollIntoView({ block: "nearest" });
    },
  });
  const start = (id?: string) => {
    setReply(id);
    if (id) drafts.set(replyKey, id);
    else drafts.delete(replyKey);
    setOpen(true);
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.closest("form")?.scrollIntoView({ block: "nearest" });
    });
  };
  function closeReply() {
    setReply(undefined);
    drafts.delete(replyKey);
    if (margin) setOpen(false);
  }
  useEffect(() => {
    const el = field.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(132, el.scrollHeight) + "px";
    }
  }, [open, value]);
  const label = !shared
    ? "Write a private note…"
    : parent
      ? "Write a reply…"
      : shown.length
        ? "Add a comment…"
        : "Start a discussion…";
  const submitLabel = !shared
    ? "Add note"
    : parent
      ? "Send reply"
      : "Add comment";

  return (
    <div className="conversation">
      {heading && (
        <div className="discussion-head row justify-between gap-3.5 border-t border-[#cfccbf]">
          <h2 className="text-[16px] font-[615] tracking-[-0.025em]">
            {heading}{" "}
            {shown.length > 0 && (
              <span className="text-caption text-soft ml-1 font-[460]">
                {shown.length}
              </span>
            )}
          </h2>
          {action}
        </div>
      )}
      <div className="thread">
        {shown.map((n) => {
          const mine = n.author.id === user.id;
          const original = n.parentId ? byId.get(n.parentId) : undefined;
          return (
            <div
              key={n.id}
              id={"comment-" + n.id}
              tabIndex={-1}
              className={`comment ${original ? "reply" : ""} ${target === n.id ? "target" : ""}`}
            >
              <Avatar person={n.author} size={margin ? 28 : 32} />
              <div className="flex-1">
                <div className="comment-by">
                  <b>{mine ? "You" : (n.author.name ?? "Reader")}</b>
                  <When date={n.createdAt} />
                  <div className="comment-actions">
                    {write && shared && (
                      <button
                        className="reply-to"
                        type="button"
                        aria-label={"Reply to " + (n.author.name ?? "reader")}
                        onClick={() => start(n.id)}
                      >
                        <Reply size={15} />
                      </button>
                    )}
                    <Share
                      link={link}
                      focus={{ id: n.id, kind: "comment", excerpt: n.text }}
                    />
                  </div>
                </div>
                {original && shared && original.parentId && (
                  <button
                    type="button"
                    className="parent-link"
                    onClick={() => {
                      const el = document.getElementById(
                        "comment-" + original.id,
                      );
                      el?.focus({ preventScroll: true });
                      el?.scrollIntoView({ block: "center" });
                    }}
                  >
                    <Reply size={12} />
                    <span>
                      {original.author.id === user.id
                        ? "You"
                        : (original.author.name ?? "Reader")}{" "}
                      · {original.text}
                    </span>
                  </button>
                )}
                <p>{n.text}</p>
              </div>
            </div>
          );
        })}
        {write && !open && (
          <button className="inline-reply" onClick={() => start()}>
            <Reply size={15} />
            {shared
              ? shown.length
                ? "Reply"
                : "Discuss highlight"
              : "Add note"}
          </button>
        )}
      </div>
      {!write && (
        <p className="view-only muted mt-[18px]">You have view-only access.</p>
      )}
      {write && open && (
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            if (!value.trim() || create.isPending) return;
            create.mutate({
              linkId: link.id,
              text: value.trim(),
              parentId: parent?.id,
              privateOnly: !shared,
            });
          }}
        >
          {reply && parent && shared && (
            <div className="replying row">
              <span>
                Replying to{" "}
                {parent.author.id === user.id
                  ? "yourself"
                  : (parent.author.name ?? "reader")}{" "}
                · {parent.text}
              </span>
              <button
                type="button"
                className="min-h-6 min-w-[26px]"
                aria-label="Cancel reply"
                onClick={closeReply}
              >
                <X size={14} />
              </button>
            </div>
          )}
          <div className="write">
            <Avatar person={user} size={25} />
            <textarea
              rows={1}
              aria-label={label}
              ref={field}
              maxLength={10000}
              placeholder={label}
              value={value}
              disabled={create.isPending}
              onChange={(e) => {
                setValue(e.target.value);
                if (e.target.value) {
                  drafts.set(key, e.target.value);
                  if (!shared) drafts.set(privateKey, "yes");
                  if (reply) drafts.set(replyKey, reply);
                  else drafts.delete(replyKey);
                } else {
                  drafts.delete(key);
                  drafts.delete(privateKey);
                  if (!reply) drafts.delete(replyKey);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
                if (e.key === "Escape" && (reply || margin)) {
                  e.preventDefault();
                  closeReply();
                }
              }}
            />
            <button
              className="send touch:min-w-[38px] touch:min-h-[42px] size-[31px] shrink-0 rounded-md"
              title={submitLabel}
              disabled={!value.trim() || create.isPending}
              aria-label={submitLabel}
            >
              <ArrowUp size={18} />
            </button>
          </div>
          <Audience link={link} startedPrivate={drafts.has(privateKey)} />
          {create.error && (
            <p role="alert" className="error">
              {create.error.data?.code === "CONFLICT"
                ? create.error.message
                : "Couldn’t save your note. Check your access and try again."}
            </p>
          )}
        </form>
      )}
    </div>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Reply, X } from "lucide-react";
import { api } from "~/trpc/react";
import { useDiscussionUpdates } from "~/lib/pusher";
import {
  type Article,
  type Note,
  Avatar,
  When,
  Audience,
  sharedWith,
  Original,
} from "./common";
import { useReader } from "./reading-context";

export type Entry = Pick<
  Note,
  "id" | "author" | "linkId" | "quote" | "parentId" | "createdAt" | "text"
> &
  Partial<Pick<Note, "rangeSelector" | "rangeStart" | "rangeEnd">>;
export type Conversation = { root: Entry; replies: Entry[] };

// A passage is a top-level comment. Replies may be nested more than one level
// deep. Keep each reply once, in time order, even on a narrow screen.
export function conversations(notes: Entry[]): Conversation[] {
  const index = new Map(notes.map((n) => [n.id, n]));
  const groups = new Map(
    notes
      .filter((n) => !n.parentId)
      .map((root) => [root.id, { root, replies: [] as Entry[] }]),
  );
  for (const note of index.values()) {
    if (!note.parentId) continue;
    let parent = index.get(note.parentId);
    const visited = new Set<string>();
    while (parent?.parentId && !visited.has(parent.id)) {
      visited.add(parent.id);
      parent = index.get(parent.parentId);
    }
    if (parent) groups.get(parent.id)?.replies.push(note);
  }
  return Array.from(groups.values());
}
export function useDiscussion(linkId: string, refreshOnFocus = false) {
  const record = api.links.getById.useQuery({ id: linkId }, { retry: false });
  const notes = api.comment.getByLinkId.useQuery(
    { linkId },
    {
      retry: false,
      refetchOnWindowFocus: refreshOnFocus ? "always" : true,
    },
  );
  useDiscussionUpdates(record.data ? [linkId] : []);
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
  if (!entry.quote)
    return (
      <div className="text-soft my-4 leading-[1.5]">
        This highlight was saved before Knotion kept the selected words.{" "}
        <Original item={link} label="Open the page" />
      </div>
    );
  // Extension offsets belong to the source DOM. Pasted passages can carry
  // a narrower selection relative to the text the reader chose to save.
  const { quote, rangeStart, rangeEnd } = entry;
  const limited =
    !entry.rangeSelector &&
    rangeStart != null &&
    rangeEnd != null &&
    rangeStart >= 0 &&
    rangeEnd > rangeStart &&
    rangeEnd <= quote.length;
  const start = limited ? rangeStart : 0;
  const end = limited ? rangeEnd : quote.length;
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
function canWrite(link: Article, id: string) {
  return (
    link.ownerId === id ||
    link.collections.some(({ collection }) =>
      collection.invitations.some(
        (i) => i.role === "COMMENT" || i.role === "EDIT",
      ),
    )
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
  const [reply, setReply] = useState<string | undefined>(
    drafts.get("reply:" + key),
  );
  const [open, setOpen] = useState(!margin || !!draft);
  const [value, setValue] = useState(draft ?? "");
  const field = useRef<HTMLTextAreaElement>(null);
  const write = canWrite(link, user.id);
  const shared = sharedWith(link).length > 0;
  const utils = api.useUtils();
  const messages = groups.flatMap((group) => [group.root, ...group.replies]);
  const shown = messages.filter((m) => m.text.trim());
  const byId = new Map(shown.map((note) => [note.id, note]));
  const parent =
    byId.get(reply ?? target ?? "") ??
    (anchored && shared ? shown.at(-1) : undefined) ??
    (anchored ? first : undefined);
  const create = api.comment.create.useMutation({
    async onSuccess() {
      drafts.delete(key);
      drafts.delete("reply:" + key);
      setValue("");
      setReply(undefined);
      onSent?.();
      await Promise.all([
        utils.comment.getByLinkId.invalidate({ linkId: link.id }),
        utils.comment.highlights.invalidate(),
        utils.links.library.invalidate(),
        utils.links.getById.invalidate({ id: link.id }),
      ]);
      if (margin) setOpen(false);
      else field.current?.closest("form")?.scrollIntoView({ block: "nearest" });
    },
  });
  const start = (id?: string) => {
    setReply(id);
    if (id) drafts.set("reply:" + key, id);
    setOpen(true);
    requestAnimationFrame(() => {
      field.current?.focus({ preventScroll: true });
      field.current?.closest("form")?.scrollIntoView({ block: "nearest" });
    });
  };
  function closeReply() {
    setReply(undefined);
    drafts.delete("reply:" + key);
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
          const nested = n.parentId && byId.has(n.parentId);
          return (
            <div
              key={n.id}
              className={`comment ${nested ? "reply" : ""} ${target === n.id && shown.length > 2 ? "target" : ""}`}
            >
              <Avatar person={n.author} size={margin ? 28 : 32} />
              <div className="flex-1">
                <div className="comment-by">
                  <b>{mine ? "You" : (n.author.name ?? "Reader")}</b>
                  <When date={n.createdAt} />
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
                </div>
                <p>{n.text}</p>
              </div>
            </div>
          );
        })}
        {write && !open && (
          <button
            className="inline-reply"
            onClick={() => start(shared ? shown.at(-1)?.id : undefined)}
          >
            <Reply size={15} />
            {shown.length && shared ? "Reply" : "Add note"}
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
            });
          }}
        >
          {reply && parent && (
            <div className="row text-caption text-mid gap-[7px] pb-[7px] wrap-anywhere">
              Replying to{" "}
              {parent.author.id === user.id
                ? "yourself"
                : (parent.author.name ?? "reader")}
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
                if (e.target.value) drafts.set(key, e.target.value);
                else drafts.delete(key);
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
          <Audience link={link} />
          {create.error && (
            <p role="alert" className="error">
              Couldn’t save your note. Check your access and try again.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

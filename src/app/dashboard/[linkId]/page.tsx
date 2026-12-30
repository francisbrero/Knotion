"use client";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Folder, Highlighter, Pencil, Trash2 } from "lucide-react";
import { api } from "~/trpc/react";
import { canComment, isShared } from "~/lib/article";
import { ArticleInvitation, Share } from "../../_components/Share";
import { ArchiveButton } from "../../_components/Archive";
import {
  type Article,
  articlePath,
  Audience,
  Avatar,
  Cover,
  Empty,
  Failure,
  highlights,
  home,
  host,
  Loading,
  Modal,
  Original,
  title,
} from "../../_components/common";
import {
  Discussion,
  Passage,
  conversations,
  isPassage,
} from "../../_components/Discussion";
import { Page, useReader } from "../../_components/reading-context";
import { LinkForm, useRefreshLibrary } from "../../_components/LinkForm";

export default function LinkDetailPage() {
  const { linkId: id } = useParams<{ linkId: string }>();
  const query = useSearchParams();
  const back = query.get("back") ?? home;
  const returnTo = /^\/(dashboard(\/highlights)?|inbox)(\?|$)/.test(back)
    ? back
    : home;
  const source = returnTo.startsWith("/inbox")
    ? "Inbox"
    : returnTo.startsWith(highlights)
      ? "Highlights"
      : returnTo.includes("view=archive")
        ? "Archive"
        : "Library";
  const focus = query.get("focus");
  const [overlay, setOverlay] = useState<"edit" | "delete" | "quote" | null>(
    null,
  );
  const router = useRouter();
  const { user, toast } = useReader();
  const refresh = useRefreshLibrary();
  const close = () => setOverlay(null);
  const record = api.links.open.useQuery(
    { id },
    { retry: false, refetchOnWindowFocus: "always" },
  );
  const invitations = api.sharing.incoming.useQuery();
  const invitation = invitations.data?.find((item) => item.linkId === id);
  const notes = api.comment.getByLinkId.useQuery(
    { linkId: id },
    { enabled: !!record.data, retry: false, refetchOnWindowFocus: "always" },
  );
  const link = record.data;
  const remove = api.links.delete.useMutation({
    onSuccess: async () => {
      router.replace(home);
      toast("Link deleted");
      await refresh({ deleted: true });
    },
  });
  const targetRef = useRef<HTMLElement>(null);
  const ready = record.isSuccess && notes.isSuccess;
  useEffect(() => {
    if (ready && focus && targetRef.current) {
      const section = targetRef.current;
      const target = section.querySelector(".comment.target") ?? section;
      if (section.classList.contains("focused")) {
        const mark = section.querySelector("mark");
        if (mark) {
          mark.scrollIntoView({
            block:
              mark.getBoundingClientRect().height > window.innerHeight / 2
                ? "start"
                : "center",
          });
          return;
        }
      }
      target.scrollIntoView({ block: "center" });
    }
  }, [focus, ready]);
  if (record.isLoading || (!link && invitations.isLoading))
    return (
      <Page ready={false}>
        <Loading label="Loading link…" />
      </Page>
    );
  if (!link && invitation)
    return (
      <Page>
        <section className="invite-landing">
          <h1>Article invitation</h1>
          <ArticleInvitation item={invitation} inline />
        </section>
      </Page>
    );
  if (!link || record.isError)
    return (
      <Page>
        <Empty heading="Link unavailable">
          <p>It may have been deleted or access may have changed.</p>
          <Link href={returnTo} className="secondary">
            Back to {source}
          </Link>
        </Empty>
      </Page>
    );
  const owner = link.ownerId === user.id;
  const shared = isShared(link);
  const write = canComment(link, user.id);
  const all = conversations(notes.data ?? []);
  const clips = all.filter((group) => isPassage(group.root));
  const general = all.filter((group) => !isPassage(group.root));
  const heading = shared ? "Discussion" : "Private notes";
  const hasTarget = (group: (typeof all)[number]) =>
    group.root.id === focus || group.replies.some((n) => n.id === focus);
  return (
    <Page ready={ready} className="reading">
      <article>
        <div className="back-row">
          <Link className="back-paper" href={returnTo} replace scroll={false}>
            <ArrowLeft size={17} />
            {source}
          </Link>
          {owner && (
            <>
              <ArchiveButton item={link} verbose />
              <button
                aria-label="Edit link"
                title="Edit link"
                className="icon"
                onClick={() => setOverlay("edit")}
              >
                <Pencil size={16} />
              </button>
            </>
          )}
          <Share link={link} />
        </div>
        {invitation && <ArticleInvitation item={invitation} inline />}
        {!owner && (
          <div className="shared-by article-owner">
            <Avatar person={link.owner} size={26} />
            Shared by {link.owner.name ?? "a reader"} ·{" "}
            {write ? "Can comment" : "View only"}
          </div>
        )}
        <div className="reading-source">
          <div>
            <span className="library-meta">
              {link.author && link.author + " · "}
              {host(link)}
            </span>
            <h1>{title(link)}</h1>
            {link.description && <p>{link.description}</p>}
          </div>
          <Cover item={link} variant="large" />
        </div>
        <div className="reading-meta">
          <Original item={link} label="Read original" />
          {link.collections.map(({ collection }) => (
            <Link
              key={collection.id}
              href={
                home +
                "?" +
                new URLSearchParams({
                  collection: collection.id,
                  ...(!owner && { view: "shared" }),
                }).toString()
              }
            >
              <Folder size={14} />
              {collection.name}
            </Link>
          ))}
          <div className="tags">
            {link.tags.map(({ tag }) => (
              <Link
                href={home + "?tag=" + encodeURIComponent(tag.id)}
                key={tag.id}
              >
                #{tag.name}
              </Link>
            ))}
          </div>
          {write && (
            <button className="flat" onClick={() => setOverlay("quote")}>
              <Highlighter size={16} />
              Add highlight
            </button>
          )}
        </div>
        {notes.isLoading ? (
          <Loading label="Loading discussion…" />
        ) : notes.isError ? (
          <Failure retry={() => void notes.refetch()}>
            Couldn’t load the discussion.
          </Failure>
        ) : (
          <>
            {focus && !all.some(hasTarget) && (
              <p className="muted" role="status">
                That discussion is unavailable. You can still read the article
                below.
              </p>
            )}
            {clips.map((group) => (
              <section
                key={group.root.id}
                className={
                  group.root.id === focus ? "passage focused" : "passage"
                }
                ref={hasTarget(group) ? targetRef : undefined}
              >
                <Passage entry={group.root} link={link} />
                <Discussion
                  link={link}
                  groups={[group]}
                  heading={heading}
                  target={hasTarget(group) ? (focus ?? undefined) : undefined}
                />
              </section>
            ))}
            {(!clips.length || !!general.length) && (
              <section
                className="general-notes"
                ref={general.some(hasTarget) ? targetRef : undefined}
              >
                <Discussion
                  link={link}
                  groups={general}
                  heading={
                    clips.length
                      ? shared
                        ? "Article discussion"
                        : "Page notes"
                      : heading
                  }
                  target={
                    general.some(hasTarget) ? (focus ?? undefined) : undefined
                  }
                />
              </section>
            )}
            {write && clips.length > 0 && !general.length && (
              <details className="add-note">
                <summary>
                  {shared
                    ? "Start a discussion about the article"
                    : "Add a note to the page"}
                </summary>
                <Discussion link={link} groups={[]} />
              </details>
            )}
          </>
        )}
      </article>
      {overlay === "edit" && (
        <Modal name="Edit link" close={close}>
          <LinkForm
            link={link}
            close={close}
            onSaved={() => {
              toast("Changes saved");
              close();
            }}
          />
          <button className="danger-link" onClick={() => setOverlay("delete")}>
            <Trash2 size={15} />
            Delete link
          </button>
        </Modal>
      )}
      {overlay === "delete" && (
        <Modal name="Delete this link?" close={close}>
          <p>
            “{title(link)}” and its highlights and comments will be permanently
            deleted for everyone with access.
          </p>
          {remove.error && <p role="alert">Couldn’t delete this link.</p>}
          <div className="actions spaced">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button
              className="primary danger"
              disabled={remove.isPending}
              onClick={() => remove.mutate({ id })}
            >
              Delete link
            </button>
          </div>
        </Modal>
      )}
      {overlay === "quote" && (
        <AddPassage
          link={link}
          close={close}
          onCreated={(highlightId) => {
            close();
            router.replace(articlePath(id, returnTo, highlightId), {
              scroll: false,
            });
          }}
        />
      )}
    </Page>
  );
}

function AddPassage({
  link,
  close,
  onCreated,
}: {
  link: Article;
  close: () => void;
  onCreated: (highlightId: string) => void;
}) {
  const { toast } = useReader();
  const [startedPrivate] = useState(() => !isShared(link));
  const [selection, setSelection] = useState<{
    rangeStart: number;
    rangeEnd: number;
  }>();
  const selectWords = (field: HTMLTextAreaElement) => {
    const { value, selectionStart, selectionEnd } = field;
    const leading = value.length - value.trimStart().length;
    const rangeStart = Math.max(0, selectionStart - leading);
    const rangeEnd = Math.min(value.trim().length, selectionEnd - leading);
    setSelection(
      value.slice(selectionStart, selectionEnd).trim() &&
        (rangeStart > 0 || rangeEnd < value.trim().length)
        ? { rangeStart, rangeEnd }
        : undefined,
    );
  };
  const utils = api.useUtils();
  const create = api.comment.create.useMutation({
    onError(error) {
      if (error.data?.code === "CONFLICT") void utils.links.invalidate();
    },
    async onSuccess(comment) {
      await Promise.all([
        utils.comment.invalidate(),
        utils.links.library.invalidate(),
      ]);
      toast("Highlight saved");
      onCreated(comment.id);
    },
  });
  return (
    <Modal name="Add highlight" close={close}>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          if (create.isPending) return;
          const data = new FormData(e.currentTarget);
          const quote = data.get("quote");
          const text = data.get("text");
          if (typeof quote !== "string" || typeof text !== "string") return;
          create.mutate({
            linkId: link.id,
            quote: quote.trim(),
            privateOnly: !isShared(link),
            text,
            ...selection,
          });
        }}
      >
        <label>
          Passage
          <textarea
            className="excerpt"
            required
            autoFocus
            name="quote"
            onSelect={(e) => selectWords(e.currentTarget)}
            onBlur={(e) => selectWords(e.currentTarget)}
            onChange={() => setSelection(undefined)}
            aria-describedby="mark-help"
            maxLength={20000}
            rows={4}
            placeholder="Paste text from the original page…"
          />
        </label>
        <p className="muted" id="mark-help">
          {selection
            ? "The full passage will be saved with your selection highlighted."
            : "Select a phrase to highlight it, or leave the whole passage marked."}
        </p>
        <label>
          Add a note <span>(optional)</span>
          <textarea
            name="text"
            rows={3}
            maxLength={10000}
            placeholder="What stood out?"
          />
        </label>
        <Audience link={link} startedPrivate={startedPrivate} />
        {create.error && (
          <p className="error" role="alert">
            {create.error.data?.code === "CONFLICT"
              ? create.error.message
              : "Couldn’t save this highlight. Check the passage and your access."}
          </p>
        )}
        <div className="actions">
          <button className="secondary" type="button" onClick={close}>
            Cancel
          </button>
          <button disabled={create.isPending} className="primary">
            Save highlight
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Link2,
  LockKeyhole,
  Send,
  Share2,
  UsersRound,
  X,
} from "lucide-react";
import { api, type RouterOutputs } from "~/trpc/react";
import { canComment, isShared } from "~/lib/article";
import { InviteDelivery, useRevealInvitation } from "./InviteDelivery";
import {
  type Article,
  articlePath,
  Avatar,
  Cover,
  Failure,
  Loading,
  Modal,
  title,
} from "./common";
import { useReader } from "./reading-context";

type Focus = { id: string; kind: "highlight" | "comment"; excerpt: string };
type Pending = RouterOutputs["sharing"]["incoming"][number];

export function Share({
  link,
  focus,
  compact = false,
}: {
  link: Article;
  focus?: Focus;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const kind = focus?.kind ?? "article";
  const name = "Share " + kind;
  return (
    <>
      <button
        type="button"
        className={`share-button share-${kind} ${compact ? "compact" : ""}`}
        title={name}
        aria-label={compact ? name + " · " + title(link) : name}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Share2 size={kind === "comment" ? 14 : 16} />
        {kind !== "comment" && (
          <span>
            Share
            {kind === "highlight" && (
              <span className="phone:hidden"> highlight</span>
            )}
          </span>
        )}
      </button>
      {open && (
        <Modal name={name} close={() => setOpen(false)}>
          <ShareDialog link={link} focus={focus} close={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function ShareDialog({
  link,
  focus,
  close,
}: {
  link: Article;
  focus?: Focus;
  close: () => void;
}) {
  const { user } = useReader();
  const owner = user.id === link.ownerId;
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState("");
  async function copy() {
    // Never include the owner's back link, search terms or Inbox state.
    const url = new URL(
      "/dashboard/" + encodeURIComponent(link.id),
      window.location.origin,
    );
    if (focus) url.searchParams.set("focus", focus.id);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      setManual(url.href);
    }
  }
  return (
    <div className="share-dialog">
      <div className="share-scroll">
        <div className="share-preview">
          <Cover item={link} />
          <div>
            <strong>{title(link)}</strong>
            {focus?.excerpt && (
              <p>
                {focus.kind === "highlight"
                  ? "“" + focus.excerpt + "”"
                  : focus.excerpt}
              </p>
            )}
          </div>
        </div>
        {isShared(link) && canComment(link, user.id) && (
          <SendToInbox linkId={link.id} focusId={focus?.id} />
        )}
        {owner ? (
          <ManageAccess link={link} focus={focus} close={close} />
        ) : (
          <div className="shared-by">
            <Avatar person={link.owner} />
            <div>
              <b>{link.owner.name ?? "A reader"}</b> shared this article with
              you.
              <p className="muted">Only the owner can invite new readers.</p>
            </div>
          </div>
        )}
      </div>
      <div className="copy-share">
        <LockKeyhole size={16} />
        <span>
          Only people with access can open this {focus?.kind ?? "article"}.
        </span>
        <button className="secondary" onClick={copy} aria-live="polite">
          {copied ? <Check size={16} /> : <Link2 size={16} />}
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>
      </div>
      {manual && (
        <label className="manual-link">
          Select and copy this link
          <input
            readOnly
            autoFocus
            value={manual}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
    </div>
  );
}

const permissions = (
  <>
    <option value="COMMENT">Can comment</option>
    <option value="VIEW">Can view</option>
  </>
);

function SendToInbox({
  linkId,
  focusId,
}: {
  linkId: string;
  focusId?: string;
}) {
  const people = api.sharing.participants.useQuery(
    { id: linkId },
    { retry: false, refetchOnMount: "always" },
  );
  const [recipientId, choose] = useState("");
  const { toast } = useReader();
  const send = api.sharing.send.useMutation({
    onSuccess() {
      toast(
        focusId
          ? "Discussion sent to their Inbox"
          : "Article sent to their Inbox",
      );
    },
    onError() {
      void people.refetch();
    },
  });
  if (!people.data?.length) return null;
  const selected = people.data.find((person) => person.id === recipientId);
  return (
    <div className="send-discussion fields">
      <label>
        Send to someone with access
        <select
          disabled={send.isPending}
          value={selected?.id ?? ""}
          onChange={(e) => {
            choose(e.target.value);
            send.reset();
          }}
        >
          <option value="" disabled>
            Choose a reader
          </option>
          {people.data.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name ?? "Reader"}
            </option>
          ))}
        </select>
      </label>
      <button
        className="secondary"
        disabled={!selected || send.isPending || send.isSuccess}
        onClick={() => send.mutate({ linkId, focusId, recipientId })}
      >
        {send.isSuccess ? <Check size={15} /> : <Send size={15} />}
        {send.isSuccess ? "Sent" : "Send to Inbox"}
      </button>
      {send.error && (
        <p className="error" role="alert">
          Couldn’t send. Check access and try again.
        </p>
      )}
    </div>
  );
}

function ManageAccess({
  link,
  focus,
  close,
}: {
  link: Article;
  focus?: Focus;
  close: () => void;
}) {
  const linkId = link.id;
  const { toast } = useReader();
  const utils = api.useUtils();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState("");
  const list = api.sharing.access.useQuery({ id: linkId }, { retry: false });
  const refresh = () =>
    Promise.all([
      utils.sharing.access.invalidate({ id: linkId }),
      utils.sharing.participants.invalidate({ id: linkId }),
      utils.links.invalidate(),
      utils.comment.highlights.invalidate(),
    ]);
  const invite = api.sharing.invite.useMutation({
    async onSuccess() {
      setEmail("");
      setMessage("");
      await refresh();
    },
  });
  const latest = useRevealInvitation(invite.isSuccess);
  const role = api.sharing.changeRole.useMutation({
    onSuccess: async () => {
      await refresh();
      toast("Permission updated");
    },
  });
  const revoke = api.sharing.revoke.useMutation({
    async onSuccess() {
      setConfirm("");
      invite.reset();
      await refresh();
      toast("Direct invitation removed");
    },
  });
  const busy = invite.isPending || role.isPending || revoke.isPending;
  return (
    <>
      <p className="share-explanation">
        {focus ? "Readers will land on this " + focus.kind + ". " : ""}
        Invited readers can see <strong>all highlights and comments</strong> on
        this article, including existing notes.
      </p>
      <form
        className="fields invite-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          const form = new FormData(e.currentTarget);
          invite.mutate({
            linkId,
            email,
            role: form.get("role") === "VIEW" ? "VIEW" : "COMMENT",
            focusId: focus?.id,
            message,
          });
        }}
      >
        <div className="invite-fields">
          <label>
            Google email
            <input
              autoFocus={!isShared(link)}
              type="email"
              required
              maxLength={254}
              value={email}
              disabled={busy}
              placeholder="reader@example.com"
              onChange={(e) => {
                setEmail(e.target.value);
                if (invite.error || invite.isSuccess) invite.reset();
              }}
            />
          </label>
          <label>
            Permission
            <select name="role" disabled={busy}>
              {permissions}
            </select>
          </label>
        </div>
        <details>
          <summary>
            Add a message <span>(optional)</span>
          </summary>
          <textarea
            aria-label="Invitation message"
            rows={2}
            value={message}
            disabled={busy}
            maxLength={500}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What do you think of this idea?"
          />
        </details>
        {invite.error && (
          <p role="alert" className="error">
            {invite.error.message}
          </p>
        )}
        <div className="actions">
          <InviteDelivery saved={invite.isSuccess} />
          <button className="primary" disabled={busy || !email.trim()}>
            <Send size={15} />
            {invite.isPending ? "Inviting…" : "Invite"}
          </button>
        </div>
      </form>
      {list.isLoading && <Loading label="Checking access…" />}
      {list.isError && (
        <Failure retry={() => void list.refetch()}>
          Couldn’t check access.
        </Failure>
      )}
      {!!list.data?.invitations.length && (
        <section className="direct-access">
          <h3>Direct invitations</h3>
          {list.data.invitations.map((reader) => (
            <div
              className="access-person"
              key={reader.id}
              ref={
                invite.variables?.email.trim().toLowerCase() ===
                reader.inviteeEmail
                  ? latest
                  : undefined
              }
            >
              <span className="wrap-anywhere">
                {reader.inviteeEmail}
                <small className="block">
                  {reader.acceptedAt ? "Joined" : "Pending"}
                </small>
              </span>
              {confirm === reader.id ? (
                <>
                  <button
                    className="flat"
                    disabled={busy}
                    onClick={() => setConfirm("")}
                  >
                    Cancel
                  </button>
                  <button
                    className="danger-link"
                    disabled={busy}
                    onClick={() => revoke.mutate({ id: reader.id })}
                  >
                    Confirm removal
                  </button>
                </>
              ) : (
                <>
                  <select
                    aria-label={"Permission for " + reader.inviteeEmail}
                    disabled={busy}
                    value={reader.role}
                    onChange={(e) =>
                      role.mutate({
                        id: reader.id,
                        role: e.target.value === "VIEW" ? "VIEW" : "COMMENT",
                      })
                    }
                  >
                    {permissions}
                  </select>
                  <button
                    className="icon"
                    title="Remove"
                    aria-label={"Remove " + reader.inviteeEmail}
                    disabled={busy}
                    onClick={() => setConfirm(reader.id)}
                  >
                    <X size={16} />
                  </button>
                </>
              )}
            </div>
          ))}
          {(revoke.error ?? role.error) && (
            <p className="error" role="alert">
              Couldn’t change access. Try again.
            </p>
          )}
        </section>
      )}
      {!!list.data?.collections.length && (
        <section className="inherited">
          <h3 className="sheet-section">
            Collection access{" "}
            <Link href="/dashboard/collections" onClick={close}>
              Manage
            </Link>
          </h3>
          <p className="muted">
            Removing a direct invitation leaves collection access in place.
          </p>
          {list.data.collections.map(({ collection }) => (
            <details key={collection.id}>
              <summary>
                <UsersRound size={15} /> {collection.name} (
                {collection.invitations.length})
              </summary>
              {collection.invitations.map((reader) => (
                <p key={reader.id}>
                  {reader.inviteeEmail} ·{" "}
                  {reader.role === "VIEW" ? "Can view" : "Can comment"}
                  {!reader.acceptedAt && " · Pending"}
                </p>
              ))}
            </details>
          ))}
        </section>
      )}
    </>
  );
}

export function ArticleInvitation({
  item,
  inline = false,
}: {
  item: Pending;
  inline?: boolean;
}) {
  const { toast } = useReader();
  const utils = api.useUtils();
  const router = useRouter();
  const respond = api.sharing.respond.useMutation({
    async onSuccess(destination) {
      await Promise.all([
        utils.sharing.incoming.invalidate(),
        utils.links.invalidate(),
        utils.comment.invalidate(),
        utils.notifications.invalidate(),
      ]);
      if (destination) {
        const path = articlePath(
          destination.linkId,
          "/inbox",
          destination.focusId ?? undefined,
        );
        if (!inline) router.push(path);
        else if (
          destination.focusId &&
          !new URLSearchParams(window.location.search).has("focus")
        )
          router.replace(path);
        toast("Article added to Shared");
      } else {
        if (inline) router.replace("/inbox");
        toast("Invitation declined");
      }
    },
    onError() {
      toast("This invitation is no longer available.");
      void utils.sharing.incoming.invalidate();
    },
  });
  return (
    <div className="invitation article-invitation">
      <div className="shared-by">
        <Avatar person={item.owner} size={33} />
        <p>
          <b>{item.owner.name ?? "A reader"}</b> invited you to{" "}
          {item.role === "VIEW" ? "view" : "discuss"} an article.
        </p>
      </div>
      {item.message && <p className="invite-message">{item.message}</p>}
      <p className="muted">
        {item.discussion
          ? "Accept to go straight to the shared discussion."
          : "Accept to see the article and its discussions."}
      </p>
      <div className="actions">
        <button
          className="secondary"
          disabled={respond.isPending}
          onClick={() => respond.mutate({ id: item.id, accept: false })}
        >
          Decline
        </button>
        <button
          className="primary"
          disabled={respond.isPending}
          onClick={() => respond.mutate({ id: item.id, accept: true })}
        >
          Accept
        </button>
      </div>
    </div>
  );
}

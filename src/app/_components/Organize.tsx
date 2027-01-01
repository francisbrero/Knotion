"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Form } from "./Form";
import {
  CopyInvitation,
  InviteDelivery,
  useRevealInvitation,
} from "./InviteDelivery";
import {
  ArrowLeft,
  Folder,
  Hash,
  Plus,
  Pencil,
  Trash2,
  UsersRound,
} from "lucide-react";
import { api } from "~/trpc/react";
import { Empty, Failure, home, Loading, Modal, withQuery } from "./common";
import { useRefreshLibrary } from "./LinkForm";
import { Page, useReader } from "./reading-context";

type Item = {
  id: string;
  name: string;
  visibility?: string;
  _count: { links: number; invitations?: number };
};
type Task =
  | { type: "add" }
  | { type: "edit" | "delete" | "access"; item: Item };
export function Organize({ collections = false }: { collections?: boolean }) {
  const [task, setTask] = useState<Task | null>(null);
  const close = () => setTask(null);
  const folders = api.collections.getAll.useQuery(undefined, {
    enabled: collections,
  });
  const tags = api.tags.getAll.useQuery(undefined, { enabled: !collections });
  const result = collections ? folders : tags;
  const singular = collections ? "collection" : "tag";
  const heading = collections ? "Collections" : "Tags";
  const add = (
    <button className="primary" onClick={() => setTask({ type: "add" })}>
      <Plus size={16} />
      New {singular}
    </button>
  );
  return (
    <Page className="organize" ready={!result.isLoading}>
      <div className="paper-width">
        <div className="back-row">
          <Link href={home} className="back-paper">
            <ArrowLeft size={17} />
            Library
          </Link>
          <Link
            href={collections ? "/dashboard/tags" : "/dashboard/collections"}
          >
            {collections ? "Tags" : "Collections"}
          </Link>
        </div>
        <div className="paper-head justify-between">
          <h1>{heading}</h1>
          {add}
        </div>
        {result.isLoading ? (
          <Loading />
        ) : result.isError ? (
          <Failure retry={() => void result.refetch()} />
        ) : result.data?.length ? (
          <ul>
            {result.data.map((item: Item) => (
              <li key={item.id}>
                <Link href={withQuery(home, { [singular]: item.id })}>
                  {collections ? <Folder size={19} /> : <Hash size={18} />}
                  <div>
                    <strong className="text-[16px] font-[580]">
                      {item.name}
                    </strong>
                    <small className="block">
                      {item.visibility &&
                        (item.visibility === "SHARED"
                          ? "Shared · "
                          : "Private · ")}
                      {item._count.links}{" "}
                      {item._count.links === 1 ? "link" : "links"}
                    </small>
                  </div>
                </Link>
                {(item.visibility === "SHARED" ||
                  !!item._count.invitations) && (
                  <button
                    title="Manage access"
                    aria-label={"Manage access to " + item.name}
                    className="flat"
                    onClick={() => setTask({ type: "access", item })}
                  >
                    <UsersRound size={17} />
                    <span>Manage access</span>
                  </button>
                )}
                <button
                  aria-label={"Edit " + item.name}
                  title="Edit"
                  className="icon"
                  onClick={() => setTask({ type: "edit", item })}
                >
                  <Pencil size={16} />
                </button>
                <button
                  aria-label={"Delete " + item.name}
                  title="Delete"
                  className="icon"
                  onClick={() => setTask({ type: "delete", item })}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty heading={collections ? "No collections yet" : "No tags yet"}>
            <p>
              {collections
                ? "Group articles for yourself or a reading group."
                : "Use tags to find related pages across collections."}
            </p>
          </Empty>
        )}
      </div>
      {task &&
        (task.type === "access" ? (
          <Access item={task.item} close={close} />
        ) : (
          <Edit task={task} close={close} collections={collections} />
        ))}
    </Page>
  );
}

function Edit({
  task,
  close,
  collections,
}: {
  task: Task;
  close: () => void;
  collections: boolean;
}) {
  const singular = collections ? "collection" : "tag";
  const item = task.type === "add" ? undefined : task.item;
  const remove = task.type === "delete";
  const [name, setName] = useState(item?.name ?? "");
  const [shared, setShared] = useState(item?.visibility === "SHARED");
  const refresh = useRefreshLibrary();
  const client = api.useUtils().client;
  const { toast } = useReader();
  const save = useMutation({
    async mutationFn() {
      const resource = collections ? client.collections : client.tags;
      const input = {
        name: name.trim(),
        visibility: shared ? ("SHARED" as const) : ("PRIVATE" as const),
      };
      if (remove && item) await resource.delete.mutate({ id: item.id });
      else if (item) await resource.update.mutate({ id: item.id, ...input });
      else await resource.create.mutate(input);
    },
    async onSuccess() {
      await refresh();
      close();
      toast(
        (collections ? "Collection" : "Tag") +
          (remove ? " deleted" : item ? " updated" : " created"),
      );
    },
  });
  return (
    <Modal
      name={
        remove
          ? "Delete " + singular + "?"
          : (item ? "Edit " : "New ") + singular
      }
      close={close}
    >
      <Form
        submit={() => save.mutate()}
        close={close}
        danger={remove}
        disabled={save.isPending || (!remove && !name.trim())}
        error={save.error?.message}
        label={
          remove
            ? "Delete " + singular
            : item
              ? "Save changes"
              : "Create " + singular
        }
      >
        {remove ? (
          <p>
            Remove “{item?.name}” from all links? Your saved links and notes
            will stay in the library.
            {collections &&
              " Readers will lose access through this collection."}
          </p>
        ) : (
          <>
            <label>
              Name
              <input
                value={name}
                maxLength={collections ? 150 : 120}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                required
                placeholder={collections ? "Design studio" : "design"}
              />
            </label>
            {collections && (
              <>
                <label>
                  Access
                  <select
                    value={shared ? "SHARED" : "PRIVATE"}
                    onChange={(e) => setShared(e.target.value === "SHARED")}
                  >
                    <option value="PRIVATE">Private</option>
                    <option value="SHARED">Shared</option>
                  </select>
                </label>
                <p className="muted">
                  {shared
                    ? "Invite readers with Manage access after saving. Readers can see every link and its notes."
                    : "Only you can open this collection."}
                </p>
              </>
            )}
          </>
        )}
      </Form>
    </Modal>
  );
}

function Access({ item, close }: { item: Item; close: () => void }) {
  const { toast } = useReader();
  const utils = api.useUtils();
  const [email, setEmail] = useState("");
  const list = api.collections.invitations.useQuery({ id: item.id });
  const update = () =>
    Promise.all([
      utils.collections.invalidate(),
      utils.links.invalidate(),
      utils.comment.highlights.invalidate(),
    ]);
  const invite = api.collections.invite.useMutation({
    async onSuccess() {
      setEmail("");
      await update();
    },
  });
  const latest = useRevealInvitation(invite.isSuccess);
  const cancel = api.collections.revoke.useMutation({
    onSuccess: async () => {
      invite.reset();
      setRevoke("");
      await update();
      toast("Access removed");
    },
  });
  const [revoke, setRevoke] = useState("");
  return (
    <Modal name={"Access to " + item.name} close={close}>
      {item.visibility === "SHARED" && (
        <Form
          label="Invite to collection"
          error={invite.error?.message}
          disabled={invite.isPending || !email.trim()}
          submit={(field) =>
            invite.mutate({
              email,
              collectionId: item.id,
              role: field("role") === "VIEW" ? "VIEW" : "COMMENT",
            })
          }
        >
          <p>
            Invited readers can see every link, highlight and note in this
            collection.
          </p>
          <InviteDelivery saved={invite.isSuccess} />
          <label>
            Google email
            <input
              required
              autoFocus
              type="email"
              maxLength={254}
              disabled={invite.isPending}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (invite.error || invite.isSuccess) invite.reset();
              }}
            />
          </label>
          <label>
            Permission
            <select name="role">
              <option value="COMMENT">Can comment</option>
              <option value="VIEW">Can view</option>
            </select>
          </label>
        </Form>
      )}
      {list.isError && <Failure retry={() => void list.refetch()} />}
      {list.data?.map((person) => (
        <div
          key={person.id}
          className="access-person justify-between"
          ref={person.id === invite.data?.id ? latest : undefined}
        >
          <span className="wrap-anywhere">
            {person.inviteeEmail}
            <small className="block">
              {person.acceptedAt ? "Joined" : "Pending"} ·{" "}
              {person.role === "VIEW" ? "Can view" : "Can comment"}
            </small>
            {!person.acceptedAt && (
              <CopyInvitation
                path={"/invite/" + encodeURIComponent(person.id)}
              />
            )}
          </span>
          {revoke === person.id ? (
            <button
              className="danger-link"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate({ id: person.id })}
            >
              Confirm removal
            </button>
          ) : (
            <button className="flat" onClick={() => setRevoke(person.id)}>
              Remove
            </button>
          )}
        </div>
      ))}
      {cancel.error && (
        <p role="alert" className="error">
          Couldn’t remove access.
        </p>
      )}
    </Modal>
  );
}

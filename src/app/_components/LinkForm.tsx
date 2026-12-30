"use client";
import { useState } from "react";
import Link from "next/link";
import { api } from "~/trpc/react";
import type { Article } from "./common";

export function useRefreshLibrary() {
  const utils = api.useUtils();
  return ({ deleted = false } = {}) =>
    Promise.all([
      utils.links.library.invalidate(),
      utils.links.open.invalidate(
        undefined,
        deleted ? { refetchType: "none" } : undefined,
      ),
      utils.links.getById.invalidate(
        undefined,
        deleted ? { refetchType: "none" } : undefined,
      ),
      utils.comment.highlights.invalidate(),
      utils.tags.invalidate(),
      utils.collections.invalidate(),
      utils.notifications.invalidate(),
    ]);
}
type Props = {
  link?: Article;
  initialUrl?: string;
  initialTitle?: string;
  close: () => void;
  onSaved: (id: string) => void;
};
export function LinkForm({
  link,
  initialUrl,
  initialTitle,
  close,
  onSaved,
}: Props) {
  const folders = api.collections.getAll.useQuery();
  const refresh = useRefreshLibrary();
  const success = async ({ id }: { id: string }) => {
    await refresh();
    onSaved(id);
  };
  const add = api.links.create.useMutation({ onSuccess: success });
  const edit = api.links.update.useMutation({ onSuccess: success });
  const request = link ? edit : add;
  const [selected, setSelected] = useState(
    () => link?.collections.map((row) => row.collection.id) ?? [],
  );
  const [other, setOther] = useState(false);
  const [validation, setValidation] = useState("");
  const share = folders.data?.some(
    (c) =>
      selected.includes(c.id) &&
      (c.visibility === "SHARED" || c._count.invitations > 0),
  );
  const multi = other || selected.length > 1;
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (request.isPending) return;
    const values = new FormData(e.currentTarget);
    const value = (key: string) => {
      const field = values.get(key);
      return typeof field === "string" ? field.trim() : "";
    };
    const url = value("url");
    if (
      !URL.canParse(url) ||
      !/^https?:\/\//i.test(url) ||
      new URL(url).username ||
      new URL(url).password
    ) {
      setValidation(
        "Enter a complete http or https link without login details.",
      );
      return;
    }
    setValidation("");
    const data = {
      url,
      title: value("title"),
      description: value("description"),
      tags: value("tags")
        .split(",")
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
      collectionIds: selected,
    };
    if (link) edit.mutate({ ...data, id: link.id });
    else add.mutate(data);
  }
  return (
    <form className="fields" onSubmit={submit}>
      <label>
        URL
        <input
          type="url"
          name="url"
          required
          autoFocus
          placeholder="https://…"
          defaultValue={link?.url ?? initialUrl}
        />
      </label>
      <label>
        Title <span>(optional)</span>
        <input
          name="title"
          placeholder="Use the page title"
          defaultValue={link?.title ?? initialTitle}
        />
      </label>
      {multi ? (
        <fieldset className="checks">
          <legend>Collections</legend>
          {folders.data?.map((c) => (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={selected.includes(c.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, c.id]
                      : selected.filter((id) => id !== c.id),
                  )
                }
              />
              {c.name} · {c.visibility === "SHARED" ? "Shared" : "Private"}
            </label>
          ))}
        </fieldset>
      ) : (
        <div>
          <label>
            Collection
            <select
              disabled={!folders.data}
              value={selected[0] ?? ""}
              onChange={(e) =>
                setSelected(e.target.value ? [e.target.value] : [])
              }
            >
              <option value="">
                {folders.isLoading ? "Loading…" : "No collection"}
              </option>
              {folders.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.visibility === "SHARED" ? "Shared" : "Private"}
                </option>
              ))}
            </select>
          </label>
          {(folders.data?.length ?? 0) > 1 && (
            <button
              type="button"
              className="fine-link"
              onClick={() => setOther(true)}
            >
              Choose multiple collections
            </button>
          )}
          {folders.data?.length === 0 && (
            <Link
              className="fine-link"
              onClick={close}
              target="_blank"
              href="/dashboard/collections"
            >
              Create a collection
            </Link>
          )}
        </div>
      )}
      {folders.isError && (
        <button
          type="button"
          className="fine-link"
          onClick={() => void folders.refetch()}
        >
          Couldn’t load collections. Retry
        </button>
      )}
      {(!!share || !!link?._count.invitations) && (
        <p className="muted">
          Invited readers can see the link, its highlights and the entire
          discussion.
          {!!link?._count.invitations &&
            " Direct invitations stay in place when you change collections."}
        </p>
      )}
      <label>
        Tags <span>(comma separated)</span>
        <input
          name="tags"
          defaultValue={link?.tags.map(({ tag }) => tag.name).join(", ")}
          placeholder="design, essays"
        />
      </label>
      <details open={!!link?.description}>
        <summary>Description</summary>
        <label>
          <textarea
            aria-label="Description"
            name="description"
            rows={3}
            defaultValue={link?.description ?? ""}
            placeholder="Use the page description"
          />
        </label>
      </details>
      {(validation || request.error) && (
        <p className="error" role="alert">
          {validation || request.error?.message}
        </p>
      )}
      <div className="actions">
        <button type="button" onClick={close} className="secondary">
          Cancel
        </button>
        <button
          disabled={request.isPending || (!folders.data && !!link)}
          className="primary"
        >
          {request.isPending ? "Saving…" : link ? "Save changes" : "Save link"}
        </button>
      </div>
    </form>
  );
}

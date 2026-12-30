"use client";
import { Archive, ArchiveRestore } from "lucide-react";
import { api } from "~/trpc/react";
import { useReader } from "./reading-context";
import { type Article, title } from "./common";

export function ArchiveButton({
  item,
  verbose = false,
}: {
  item: Article;
  verbose?: boolean;
}) {
  const { user, toast } = useReader();
  const utils = api.useUtils();
  const archived = !!item.archivedAt;
  const undo = api.links.archive.useMutation();
  const mutation = api.links.archive.useMutation({
    async onSuccess(_, input) {
      await utils.links.invalidate();
      toast(input.archived ? "Moved to archive" : "Moved to saved", () => {
        void undo
          .mutateAsync({ ...input, archived: !input.archived })
          .then(() => utils.links.invalidate())
          .catch(() => toast("Couldn’t undo that change."));
      });
    },
    onError: () => toast("Couldn’t move this link. Try again."),
  });
  if (item.ownerId !== user.id) return null;
  const label = archived ? "Move to saved" : "Archive";
  const Icon = archived ? ArchiveRestore : Archive;
  return (
    <button
      aria-label={label + " · " + title(item)}
      title={label}
      className={verbose ? "flat" : "icon"}
      disabled={mutation.isPending}
      onClick={() => mutation.mutate({ id: item.id, archived: !archived })}
    >
      <Icon size={17} />
      {verbose && <span>{label}</span>}
    </button>
  );
}

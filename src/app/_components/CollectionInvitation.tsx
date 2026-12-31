"use client";
import { useRouter } from "next/navigation";
import { api, type RouterOutputs } from "~/trpc/react";
import { useReader } from "./reading-context";

type Invitation = RouterOutputs["collections"]["incoming"][number];

export function CollectionInvitation({
  item,
  standalone = false,
}: {
  item: Invitation;
  standalone?: boolean;
}) {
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
      if (input.accept) {
        const path =
          "/dashboard?view=shared&collection=" +
          encodeURIComponent(item.collection.id);
        if (standalone) router.replace(path);
        else router.push(path);
      } else {
        if (standalone) router.replace("/inbox");
        toast("Invitation declined");
      }
    },
    onError() {
      toast("Invitation no longer available.");
      void utils.collections.incoming.invalidate();
      if (standalone) router.refresh();
    },
  });
  return (
    <div className="invitation">
      <p>
        <b>{item.collection.owner.name ?? "A reader"}</b> invited you to{" "}
        {item.role === "VIEW" ? "view" : "discuss"}{" "}
        <b>{item.collection.name}</b>.
      </p>
      <div className="actions">
        <button
          className="secondary"
          disabled={response.isPending}
          onClick={() => response.mutate({ id: item.id, accept: false })}
        >
          Decline
        </button>
        <button
          className="primary"
          disabled={response.isPending}
          onClick={() => response.mutate({ id: item.id, accept: true })}
        >
          Accept
        </button>
      </div>
    </div>
  );
}

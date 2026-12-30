"use client";
import { useEffect } from "react";
import Pusher from "pusher-js";
import { env } from "~/env";
import { api } from "~/trpc/react";
import { getUserChannelName, getCommentChannelName } from "./channels";

let connection: Pusher | undefined;
function client() {
  return (connection ??= new Pusher(env.NEXT_PUBLIC_PUSHER_KEY, {
    cluster: env.NEXT_PUBLIC_PUSHER_CLUSTER,
  }));
}
export function useInboxUpdates(userId: string) {
  const utils = api.useUtils();
  useEffect(() => {
    const name = getUserChannelName(userId);
    const channel = client().subscribe(name);
    const refresh = () => void utils.notifications.invalidate();
    channel.bind("new-notification", refresh);
    channel.bind("notification-updated", refresh);
    channel.bind("all-notifications-read", refresh);
    channel.bind("collection-updated", () => {
      void utils.collections.invalidate();
      void utils.links.invalidate();
      void utils.comment.invalidate();
      refresh();
    });
    return () => client().unsubscribe(name);
  }, [userId, utils]);
}
export function useDiscussionUpdates(linkIds: string[]) {
  const ids = [...new Set(linkIds)].sort().join(",");
  const utils = api.useUtils();
  useEffect(() => {
    if (!ids) return;
    const subscriptions = ids.split(",").map((linkId) => {
      const name = getCommentChannelName(linkId);
      client()
        .subscribe(name)
        .bind("new-comment", () => {
          void utils.comment.getByLinkId.invalidate({ linkId });
          void utils.comment.highlights.invalidate();
          void utils.links.library.invalidate();
        });
      return name;
    });
    return () => subscriptions.forEach((name) => client().unsubscribe(name));
  }, [ids, utils]);
}

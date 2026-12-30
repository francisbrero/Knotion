"use client";
import { useEffect } from "react";
import Pusher from "pusher-js";
import { env } from "~/env";
import { api } from "~/trpc/react";
import { getUserChannelName } from "./channels";

// One subscription covers every article the reader can currently open,
// including highlights on articles that are still missing from their feed.
export function useInboxUpdates(userId: string) {
  const utils = api.useUtils();
  useEffect(() => {
    const client = new Pusher(env.NEXT_PUBLIC_PUSHER_KEY, {
      cluster: env.NEXT_PUBLIC_PUSHER_CLUSTER,
      channelAuthorization: { endpoint: "/api/pusher/auth", transport: "ajax" },
    });
    const channel = client.subscribe(getUserChannelName(userId));
    const refresh = () => void utils.invalidate();
    const inbox = () => void utils.notifications.invalidate();
    const discussion = () => {
      inbox();
      void utils.sharing.participants.invalidate();
      void utils.comment.invalidate();
      void utils.links.invalidate();
    };
    channel.bind("new-notification", discussion);
    channel.bind("notification-updated", inbox);
    channel.bind("all-notifications-read", inbox);
    channel.bind("collection-updated", refresh);
    channel.bind("pusher:subscription_succeeded", refresh);
    // Keep two readers in sync if WebSockets or Pusher authorization fail.
    const fallback = window.setInterval(() => {
      if (!channel.subscribed && document.visibilityState === "visible")
        refresh();
    }, 15000);
    return () => {
      window.clearInterval(fallback);
      channel.unbind_all();
      client.disconnect();
    };
  }, [userId, utils]);
}

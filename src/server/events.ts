import Pusher from "pusher";
import { env } from "~/env";
import { getUserChannelName, getCommentChannelName } from "~/lib/channels";

const server = new Pusher({
  appId: env.PUSHER_APP_ID,
  key: env.PUSHER_KEY,
  secret: env.PUSHER_SECRET,
  cluster: env.PUSHER_CLUSTER,
  useTLS: true,
  timeout: 2000,
});

// Channels only signal changes. Clients fetch content through authenticated tRPC.
async function signal(channel: string, event: string) {
  try {
    await server.trigger(channel, event, {});
  } catch {
    // The write is already committed. Reporting a failure would cause duplicate replies.
    console.warn("Could not deliver a live update", event);
  }
}
export const notifyLink = (linkId: string) =>
  signal(getCommentChannelName(linkId), "new-comment");
export const notifyUser = (
  userId: string,
  event:
    | "notification-updated"
    | "all-notifications-read"
    | "new-notification"
    | "collection-updated",
) => signal(getUserChannelName(userId), event);

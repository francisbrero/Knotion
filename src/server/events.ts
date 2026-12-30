import Pusher from "pusher";
import { env } from "~/env";
import { getUserChannelName } from "~/lib/channels";

const server = new Pusher({
  appId: env.PUSHER_APP_ID,
  key: env.PUSHER_KEY,
  secret: env.PUSHER_SECRET,
  cluster: env.PUSHER_CLUSTER,
  useTLS: true,
  timeout: 2000,
});

export function authorizeReader(socketId: string, userId: string) {
  return server.authorizeChannel(socketId, getUserChannelName(userId));
}

type Event =
  | "notification-updated"
  | "all-notifications-read"
  | "new-notification"
  | "collection-updated";

// One private channel per signed-in reader. Only send invalidations, even
// after checking access. Content is always fetched through authenticated tRPC.
async function signal(channels: string[], event: Event) {
  try {
    await server.trigger(channels, event, {});
  } catch {
    // The write is already committed. Reporting a failure would cause duplicate replies.
    console.warn("Could not deliver a live update", event);
  }
}

export async function notifyUsers(ids: string[], event: Event) {
  const channels = [...new Set(ids)].map(getUserChannelName);
  // Pusher allows up to 100 channels per trigger.
  const requests = [];
  for (let i = 0; i < channels.length; i += 100)
    requests.push(signal(channels.slice(i, i + 100), event));
  await Promise.all(requests);
}

export const notifyUser = (id: string, event: Event) =>
  notifyUsers([id], event);

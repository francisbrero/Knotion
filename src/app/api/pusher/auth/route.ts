import { getServerAuthSession } from "~/server/auth";
import { authorizeReader } from "~/server/events";
import { getUserChannelName } from "~/lib/channels";

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  const id = session?.user.id;
  if (!id) return new Response(null, { status: 401 });
  const body = new URLSearchParams(await request.text());
  const socket = body.get("socket_id");
  if (!socket || !/^\d+\.\d+$/.test(socket))
    return new Response(null, { status: 400 });
  if (body.get("channel_name") !== getUserChannelName(id))
    return new Response(null, { status: 403 });
  return Response.json(authorizeReader(socket, id), {
    headers: { "Cache-Control": "no-store" },
  });
}

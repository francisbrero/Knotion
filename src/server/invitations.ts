import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import type { Session } from "next-auth";
import { env } from "~/env";
import { productName } from "~/lib/brand";
import { readerIds } from "./api/audience";
import type { AfterResponse } from "./api/trpc";
import type { db as database } from "./db";
import { notifyUsers } from "./events";

type Database = typeof database;
type Invitation = {
  id: string;
  kind: "article" | "discussion" | "collection";
  email: string;
  owner: Session["user"];
};

function sender() {
  const { RESEND_API_KEY: key, INVITE_EMAIL_FROM: from, NEXTAUTH_URL } = env;
  if (!key || !from || !NEXTAUTH_URL) return;
  const app = new URL(NEXTAUTH_URL);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(app.hostname);
  if (app.protocol !== "https:" && !(local && app.protocol === "http:")) return;
  return { key, from, origin: app.origin };
}

export function inviteEmailEnabled() {
  return !!sender();
}

// Limit mail across concurrent requests, including revoke/re-invite cycles.
// Neither these counters nor provider responses are returned to the inviter.
async function allowEmail(db: Database, invite: Invitation) {
  const hour = 3_600_000;
  const now = Date.now();
  const bucket = Math.floor(now / hour);
  const expiresAt = new Date((bucket + 1) * hour);
  await db.invitationEmailLimit.deleteMany({
    where: { expiresAt: { lte: new Date(now) } },
  });
  async function withinLimit(subject: string, limit: number) {
    const key = createHash("sha256")
      .update(`${bucket}:${subject}`)
      .digest("hex");
    const row = await db.invitationEmailLimit.upsert({
      where: { key },
      create: { key, expiresAt },
      update: { count: { increment: 1 } },
    });
    return row.count <= limit;
  }
  return (
    (await withinLimit("from:" + invite.owner.id, 30)) &&
    (await withinLimit("to:" + invite.email, 5))
  );
}

// The invitation id identifies the destination. Only the invited Google
// account can accept. Keep titles, URLs, quotes and messages inside the app.
function invitationBody(invite: Invitation, origin: string) {
  const url = new URL("/invite/" + encodeURIComponent(invite.id), origin).href;
  const name = invite.owner.name?.trim();
  // Keep markup, line breaks and auto-linked domains out of display names.
  const who =
    name && /^[\p{L}\p{M} '’\-]{1,70}$/u.test(name) ? name : "A reader";
  const object = {
    article: "an article",
    discussion: "a discussion",
    collection: "a collection of articles",
  }[invite.kind];
  const introduction = `${who} shared ${object} with you.`;
  const instructions = `Sign in to ${productName} with the Google account that received this email. You can review the invitation before you accept.`;
  const footer =
    "If you weren’t expecting this invitation, you can ignore this email.";
  return {
    subject: `You’re invited to read together on ${productName}`,
    text: [introduction, instructions, "View invitation: " + url, footer].join(
      "\n\n",
    ),
    html: `<div style="max-width:480px;margin:24px auto;padding:28px;background:#faf9f4;color:#26241e;font:16px/1.55 Arial,sans-serif">
      <strong style="color:#af4021">${productName}</strong>
      <h1 style="font:normal 30px/1.15 Georgia,serif;margin:22px 0 14px">${introduction}</h1>
      <p>${instructions}</p>
      <a style="display:inline-block;padding:12px 20px;margin:8px 0;background:#292820;border-radius:5px;text-decoration:none;color:#fff" href="${url}">View invitation</a>
      <p style="color:#706e63;font-size:13px;margin-top:24px">${footer}</p>
    </div>`,
  };
}

async function send(
  db: Database,
  invite: Invitation,
  settings: NonNullable<ReturnType<typeof sender>>,
) {
  const body = JSON.stringify({
    from: `${productName} <${settings.from}>`,
    to: [invite.email],
    ...invitationBody(invite, settings.origin),
  });
  // Reuse the same payload and key if a timeout occurs after acceptance.
  for (let attempt = 0; attempt < 3; attempt++) {
    // If the owner revokes access during a retry, stop retrying.
    const where = {
      id: invite.id,
      inviteeEmail: invite.email,
      acceptedAt: null,
    };
    const ownerId = invite.owner.id;
    const pending =
      invite.kind === "collection"
        ? await db.invitation.count({
            where: { ...where, collection: { ownerId } },
          })
        : await db.linkInvitation.count({
            where: { ...where, link: { ownerId } },
          });
    if (!pending || (attempt === 0 && !(await allowEmail(db, invite)))) return;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + settings.key,
        "Content-Type": "application/json",
        "Idempotency-Key": "knotion-invite-" + invite.id,
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined);
    if (response?.ok) return;
    const status = response?.status;
    if (
      attempt === 2 ||
      (status && status < 500 && ![408, 409, 429].includes(status))
    ) {
      console.warn(
        "Invitation email could not be sent",
        status ?? "network error",
      );
      return;
    }
    await wait(status === 429 ? 1000 : 250 * (attempt + 1));
  }
}

// Called after commit. Next runs delivery after the HTTP response so callers
// cannot distinguish an account lookup from an email request by its latency.
// Direct callers (including the integration tests) await delivery instead.
export async function deliverInvitation(
  { db, afterResponse }: { db: Database; afterResponse?: AfterResponse },
  invite: Invitation,
) {
  async function deliver() {
    try {
      const readers = await readerIds(db, [invite.email]);
      await notifyUsers([invite.owner.id, ...readers], "collection-updated");
      const settings = sender();
      if (readers.length || !settings) return;
      await send(db, invite, settings);
    } catch {
      // The Inbox invitation already exists. Don't expose addresses, provider
      // bodies or keys, and don't make a caller retry the original mutation.
      console.warn("Could not deliver an invitation update");
    }
  }
  if (afterResponse) afterResponse(deliver);
  else await deliver();
}

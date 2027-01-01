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
  kind: "article" | "discussion" | "collection" | "friend";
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
async function withinLimit(db: Database, subject: string, limit: number) {
  const hour = 3_600_000;
  const now = Date.now();
  const bucket = Math.floor(now / hour);
  const expiresAt = new Date((bucket + 1) * hour);
  await db.invitationEmailLimit.deleteMany({
    where: { expiresAt: { lte: new Date(now) } },
  });
  const key = createHash("sha256").update(`${bucket}:${subject}`).digest("hex");
  const row = await db.invitationEmailLimit.upsert({
    where: { key },
    create: { key, expiresAt },
    update: { count: { increment: 1 } },
  });
  return row.count <= limit;
}
const senderAllowed = (db: Database, ownerId: string) =>
  withinLimit(db, "from:" + ownerId, 30);

async function allowEmail(db: Database, { kind, owner, email }: Invitation) {
  // inviteFriend has already counted its request against the sender.
  if (kind !== "friend" && !(await senderAllowed(db, owner.id))) return false;
  return withinLimit(db, "to:" + email, 5);
}

// The invitation id identifies the destination. Only the invited Google
// account can accept. Keep titles, URLs, quotes and messages inside the app.
function invitationBody(invite: Invitation, origin: string) {
  const name = invite.owner.name?.trim();
  // Keep markup, line breaks and auto-linked domains out of display names.
  const who =
    name && /^[\p{L}\p{M} '’\-]{1,70}$/u.test(name) ? name : "A reader";
  const { subject, introduction, instructions, action, url } =
    invite.kind === "friend"
      ? {
          subject: `Join me on ${productName}`,
          introduction: `${who} invited you to join ${productName}.`,
          instructions: `Save articles, highlight passages and discuss them with friends. Sign in to ${productName} with your Google account to start your own library.`,
          action: `Join ${productName}`,
          url: new URL("/", origin).href,
        }
      : {
          subject: `You’re invited to read together on ${productName}`,
          introduction: `${who} shared ${
            {
              article: "an article",
              discussion: "a discussion",
              collection: "a collection of articles",
            }[invite.kind]
          } with you.`,
          instructions: `Sign in to ${productName} with the Google account that received this email. You can review the invitation before you accept.`,
          action: "View invitation",
          url: new URL("/invite/" + encodeURIComponent(invite.id), origin).href,
        };
  const footer =
    "If you weren’t expecting this invitation, you can ignore this email.";
  return {
    subject,
    text: [introduction, instructions, action + ": " + url, footer].join(
      "\n\n",
    ),
    html: `<div style="max-width:480px;margin:24px auto;padding:28px;background:#faf9f4;color:#26241e;font:16px/1.55 Arial,sans-serif">
      <strong style="color:#af4021">${productName}</strong>
      <h1 style="font:normal 30px/1.15 Georgia,serif;margin:22px 0 14px">${introduction}</h1>
      <p>${instructions}</p>
      <a style="display:inline-block;padding:12px 20px;margin:8px 0;background:#292820;border-radius:5px;text-decoration:none;color:#fff" href="${url}">${action}</a>
      <p style="color:#706e63;font-size:13px;margin-top:24px">${footer}</p>
    </div>`,
  };
}

// Still waiting for an answer, and not revoked. A friend invitation disappears
// only with its inviter's account.
function pending(db: Database, { id, kind, email, owner }: Invitation) {
  const ownerId = owner.id;
  if (kind === "friend")
    return db.friendInvitation.count({ where: { id, inviterId: ownerId } });
  const where = { id, inviteeEmail: email, acceptedAt: null };
  return kind === "collection"
    ? db.invitation.count({ where: { ...where, collection: { ownerId } } })
    : db.linkInvitation.count({ where: { ...where, link: { ownerId } } });
}

// Returns false only when the provider can't have accepted the email.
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
  let maybeSent = false;
  try {
    // Reuse the same payload and key if a timeout occurs after acceptance.
    for (let attempt = 0; attempt < 3; attempt++) {
      // If the owner revokes access during a retry, stop retrying.
      if (!(await pending(db, invite))) break;
      if (attempt === 0 && !(await allowEmail(db, invite))) break;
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
      if (response?.ok) return true;
      const status = response?.status;
      const unknown = !status || status >= 500 || [408, 409].includes(status);
      maybeSent ||= unknown;
      if (attempt === 2 || !(unknown || status === 429)) {
        console.warn(
          "Invitation email could not be sent",
          status ?? "network error",
        );
        break;
      }
      await wait(status === 429 ? 1000 : 250 * (attempt + 1));
    }
  } catch {
    // Don't expose addresses, provider bodies or keys.
    console.warn("Could not deliver an invitation email");
  }
  return maybeSent;
}

// Next runs the task after the HTTP response so callers cannot distinguish an
// account lookup from an email request by its latency. Direct callers
// (including the integration tests) await it instead.
async function later(
  afterResponse: AfterResponse | undefined,
  task: () => Promise<void>,
) {
  async function run() {
    try {
      await task();
    } catch {
      // Don't expose addresses, provider bodies or keys, and don't make a
      // caller retry the original mutation.
      console.warn("Could not deliver an invitation update");
    }
  }
  if (afterResponse) afterResponse(run);
  else await run();
}

type Delivery = { db: Database; afterResponse?: AfterResponse };

// Called after commit, so the Inbox invitation already exists.
export function deliverInvitation(
  { db, afterResponse }: Delivery,
  invite: Invitation,
) {
  return later(afterResponse, async () => {
    const readers = await readerIds(db, [invite.email]);
    await notifyUsers([invite.owner.id, ...readers], "collection-updated");
    const settings = sender();
    if (readers.length || !settings) return;
    await send(db, invite, settings);
  });
}

// An invitation to the app, without any content. All of it runs after the
// response, because even claiming the address takes longer than finding it
// already claimed.
export function inviteFriend(
  { db, afterResponse }: Delivery,
  email: string,
  owner: Invitation["owner"],
) {
  return later(afterResponse, async () => {
    const settings = sender();
    if (!settings) return;
    // Count every request, or a sender near the limit could tell which
    // addresses have an account from the emails that still go out.
    if (!(await senderAllowed(db, owner.id))) return;
    if ((await readerIds(db, [email])).length) return;
    const [claim] = await db.friendInvitation.createManyAndReturn({
      select: { id: true },
      data: { inviterId: owner.id, inviteeEmail: email },
      skipDuplicates: true,
    });
    if (!claim) return;
    const { id } = claim;
    if (!(await send(db, { id, kind: "friend", email, owner }, settings)))
      await db.friendInvitation.deleteMany({ where: { id } });
  });
}

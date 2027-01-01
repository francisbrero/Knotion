// Run on a migrated, disposable local Postgres database. No real invites or events.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import Pusher from "pusher";
import { env } from "~/env";
import { canComment, isShared } from "~/lib/article";
import { getUserChannelName } from "~/lib/channels";
import { createCaller } from "~/server/api/root";
import { db } from "~/server/db";

const local =
  env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(env.DATABASE_URL).hostname,
  );

void test(
  "Invite a reader to a specific passage without sharing the rest of a collection",
  { skip: !local },
  async (t) => {
    const events: { channels: string[]; event: string; payload: unknown }[] =
      [];
    t.mock.method(
      Pusher.prototype,
      "trigger",
      async (channels: string[], event: string, payload: unknown) => {
        events.push({ channels, event, payload });
        return {};
      },
    );
    const prefix = randomUUID();
    const person = (name: string) => ({
      id: prefix + name,
      name,
      email: prefix + name + "@example.test",
    });
    const author = person("alex");
    const jo = person("jo");
    const sam = person("sam");
    const stranger = person("lee");
    const users = [author, jo, sam, stranger];
    const ids = users.map((u) => u.id);
    await db.user.createMany({ data: users });
    t.after(async () => {
      await db.comment.deleteMany({ where: { authorId: { in: ids } } });
      await db.user.deleteMany({ where: { id: { in: ids } } });
      await db.$disconnect();
    });
    const caller = (user?: { id: string; email?: string }) =>
      createCaller({
        db,
        headers: new Headers(),
        session: user ? { user, expires: "2099-01-01" } : null,
      });
    const owner = caller(author);
    const member = caller({ ...jo, email: jo.email.toUpperCase() });
    const viewer = caller(sam);
    const outside = caller(stranger);
    const anonymous = caller();
    const noEmail = caller({ id: stranger.id });
    const folder = await owner.collections.create({ name: "Personal" });
    const article = await owner.links.create({
      url: "http://127.0.0.1/essay",
      title: "A private title",
      tags: ["personal-tag"],
      collectionIds: [folder.id],
    });
    const other = await owner.links.create({
      url: "http://127.0.0.1/sketch",
      collectionIds: [folder.id],
    });
    const linkId = article.id;
    const link = { id: linkId };
    const clip = await owner.comment.create({
      linkId,
      text: "",
      quote: "A specific passage",
    });
    const root = await owner.comment.create({ linkId, text: "A second topic" });
    const invite = {
      linkId,
      email: jo.email,
      role: "COMMENT" as const,
      focusId: clip.id,
      message: "Thoughts?",
    };
    await assert.rejects(anonymous.sharing.invite(invite));
    await assert.rejects(anonymous.sharing.emailEnabled());
    assert.equal(await owner.sharing.emailEnabled(), false);
    const newcomer = { id: prefix + "new", email: prefix + "new@example.test" };
    const fetch = t.mock.method(
      globalThis,
      "fetch",
      async () => new Response(null, { status: 500 }),
    );
    await owner.sharing.invite({ ...invite, email: newcomer.email });
    assert.equal(fetch.mock.callCount(), 0);
    const offline = await db.linkInvitation.findFirstOrThrow({
      where: { linkId, inviteeEmail: newcomer.email },
    });
    await owner.sharing.revoke({ id: offline.id });
    // Without email there is nothing to send or to remember.
    await assert.rejects(anonymous.sharing.inviteFriend(newcomer), {
      code: "UNAUTHORIZED",
    });
    await assert.rejects(owner.sharing.inviteFriend(newcomer), {
      code: "PRECONDITION_FAILED",
    });
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(
      await db.friendInvitation.count({ where: { inviterId: author.id } }),
      0,
    );
    fetch.mock.restore();
    await assert.rejects(outside.sharing.invite(invite));
    await assert.rejects(owner.sharing.invite({ ...invite, linkId: other.id }));
    await assert.rejects(
      owner.sharing.invite({ ...invite, email: author.email.toUpperCase() }),
    );
    await owner.sharing.invite({
      ...invite,
      email: " " + jo.email.toUpperCase() + " ",
    });
    await assert.rejects(owner.sharing.invite(invite));
    const [pending] = await member.sharing.incoming();
    assert(pending?.discussion);
    assert.equal(pending.message, "Thoughts?");
    assert.equal(pending.owner.name, author.name);
    assert(!JSON.stringify(pending).includes("A private title"));
    assert(!JSON.stringify(pending).includes(clip.quote!));
    const accept = { id: pending.id, accept: true };
    const reply = { linkId, parentId: clip.id, text: "I agree" };
    await assert.rejects(
      owner.comment.create({ ...reply, privateOnly: true }),
      { code: "CONFLICT" },
    );
    await assert.rejects(outside.sharing.respond(accept));
    await assert.rejects(noEmail.sharing.respond(accept));
    await assert.rejects(member.sharing.access(link));
    await assert.rejects(member.links.getById(link));
    assert.equal(await member.links.open(link), null);
    await assert.rejects(member.comment.create(reply));
    assert.equal((await member.links.forPage({ url: article.url })).length, 0);
    assert.equal((await member.links.library({ scope: "shared" })).total, 0);
    assert.equal((await owner.links.library({ scope: "shared" })).total, 1);
    assert.deepEqual(await member.sharing.respond(accept), {
      linkId,
      focusId: clip.id,
    });
    await assert.rejects(member.sharing.respond(accept));
    assert.deepEqual(await member.sharing.incoming(), []);
    const accepted = (await member.notifications.list({})).notifications[0];
    assert.equal(accepted?.entityId, clip.id);
    assert.equal(accepted?.isRead, true);
    const shared = await member.links.getById(link);
    assert.deepEqual(await member.links.open(link), shared);
    assert(isShared(shared));
    assert(canComment(shared, jo.id));
    assert.deepEqual(shared.tags, []);
    assert.deepEqual(shared.collections, []);
    assert.equal(shared._count.invitations, 0);
    assert.equal((await owner.links.getById(link))._count.invitations, 1);
    assert(!JSON.stringify(shared).includes("@example.test"));
    assert.equal((await member.links.library({ scope: "shared" })).total, 1);
    assert.equal((await member.links.library({})).total, 0);
    assert.equal((await member.comment.highlights({})).total, 1);
    await assert.rejects(member.links.getById({ id: other.id }));
    await assert.rejects(member.links.update({ ...link, title: "Wrong" }));
    await assert.rejects(member.links.delete(link));
    await assert.rejects(member.sharing.revoke(accept));
    await assert.rejects(
      member.sharing.changeRole({ id: accept.id, role: "VIEW" }),
    );
    await assert.rejects(
      member.sharing.invite({ ...invite, email: stranger.email }),
    );
    await assert.rejects(noEmail.links.getById(link));
    const personal = await member.links.save({ url: article.url });
    await member.comment.create({
      linkId: personal.id,
      text: "Private draft",
      privateOnly: true,
    });
    assert.notEqual(personal.id, linkId);
    const pages = await member.links.forPage({ url: article.url });
    assert.equal(pages.length, 2);
    assert.equal(pages.find((p) => p.owned)?.id, personal.id);
    assert.equal(pages.find((p) => !p.owned)?.id, linkId);
    assert.equal(pages.find((p) => !p.owned)?.canComment, true);
    assert.equal(pages.find((p) => p.owned)?.shared, false);
    const restored = await member.links.forPage({
      url: article.url,
      highlights: true,
    });
    assert.deepEqual(
      restored.find((p) => !p.owned)?.highlights?.map((n) => n.id),
      [clip.id],
    );
    await assert.rejects(
      member.comment.create({ ...reply, linkId: personal.id }),
    );

    // A member with two paths receives one notification. VIEW cannot override
    // COMMENT on another path or authorize a write on its own.
    const group = await owner.collections.create({
      name: "Studio",
      visibility: "SHARED",
    });
    await owner.collections.addLink({ linkId, collectionId: group.id });
    const joined = await owner.collections.invite({
      collectionId: group.id,
      email: jo.email,
      role: "VIEW",
    });
    await member.collections.respond({ id: joined.id, accept: true });
    assert.equal(
      (await member.links.getById(link)).collections[0]?.collection._count
        .invitations,
      0,
    );
    await owner.sharing.invite({ ...invite, email: sam.email, role: "VIEW" });
    const [view] = await viewer.sharing.incoming();
    assert(view);
    const share = { linkId, focusId: clip.id, recipientId: sam.id };
    await assert.rejects(owner.sharing.send(share));
    await viewer.sharing.respond({ id: view.id, accept: true });
    await owner.sharing.invite({
      ...invite,
      email: stranger.email,
      focusId: root.id,
    });
    assert(!canComment(await viewer.links.getById(link), sam.id));
    assert.deepEqual(
      (await owner.sharing.participants(link)).map((p) => p.id).sort(),
      [jo.id, sam.id].sort(),
    );
    assert.deepEqual(
      (await member.sharing.participants(link)).map((p) => p.id),
      [author.id],
    );
    await assert.rejects(noEmail.sharing.participants(link));
    await assert.rejects(viewer.sharing.participants(link));
    await assert.rejects(
      viewer.sharing.send({ ...share, recipientId: author.id }),
    );
    await assert.rejects(member.sharing.send(share));
    await assert.rejects(
      owner.sharing.send({ ...share, recipientId: author.id }),
    );
    await assert.rejects(owner.sharing.send({ ...share, linkId: other.id }));
    await assert.rejects(viewer.comment.create(reply));
    await assert.rejects(
      viewer.comment.create({ linkId, quote: "No", text: "" }),
    );
    const newClip = await owner.comment.create({
      linkId,
      quote: "Another passage",
      text: "Look!",
    });
    const count = async (c: typeof member) =>
      (await c.notifications.count()).count;
    assert.deepEqual(
      await Promise.all([owner, member, viewer, outside].map(count)),
      [0, 1, 1, 0],
    );
    assert.equal(
      (await member.notifications.list({})).notifications[0]?.comment?.id,
      newClip.id,
    );
    const event = events.at(-1);
    assert.equal(event?.event, "new-notification");
    assert.deepEqual(event.payload, {});
    assert.deepEqual(
      event.channels.sort(),
      [author, jo, sam].map((u) => getUserChannelName(u.id)).sort(),
    );
    const response = await member.comment.create(reply);
    const nested = await owner.comment.create({
      ...reply,
      parentId: response.id,
      text: "Thanks!",
    });
    const notes = await viewer.comment.getByLinkId({ linkId });
    assert.equal(notes.find((n) => n.id === nested.id)?.parentId, response.id);
    assert.equal(notes.find((n) => n.id === response.id)?.parentId, clip.id);
    assert.deepEqual(
      await Promise.all([owner, member, viewer, outside].map(count)),
      [1, 2, 3, 0],
    );
    await member.comment.create({
      linkId,
      quote: "From Jo",
      text: "A new idea",
    });
    await owner.sharing.send({ ...share, focusId: response.id });
    const forwarded = (await viewer.notifications.list({})).notifications[0];
    assert(forwarded);
    assert.equal(forwarded.type, "DISCUSSION_SHARED");
    assert.equal(forwarded.sender?.name, author.name);
    assert.equal(forwarded.comment?.author.name, jo.name);
    assert.equal(forwarded.entityId, response.id);
    await assert.rejects(member.notifications.get({ id: forwarded.id }));
    await member.sharing.send({ ...share, recipientId: author.id });
    assert.equal(
      (await owner.notifications.list({})).notifications[0]?.sender?.name,
      jo.name,
    );
    await owner.sharing.send({ linkId, recipientId: sam.id });
    const sentArticle = (await viewer.notifications.list({})).notifications[0];
    assert(sentArticle);
    assert.equal(sentArticle.type, "ARTICLE_SHARED");
    assert.equal(sentArticle.article?.title, article.title);
    assert.equal(sentArticle.sender?.name, author.name);
    assert.equal(sentArticle.comment, null);
    assert.deepEqual(
      await viewer.notifications.get({ id: sentArticle.id }),
      sentArticle,
    );
    await assert.rejects(outside.sharing.send({ linkId, recipientId: jo.id }));
    await assert.rejects(member.notifications.get({ id: sentArticle.id }));
    await owner.sharing.changeRole({ id: accept.id, role: "VIEW" });
    assert(!canComment(await member.links.getById(link), jo.id));
    await assert.rejects(member.comment.create(reply));
    await owner.sharing.revoke({ id: accept.id });
    assert.equal((await member.links.getById(link)).collections.length, 1);
    await owner.collections.revoke({ id: joined.id });
    await assert.rejects(member.comment.getByLinkId({ linkId }));
    assert.equal((await member.links.forPage({ url: article.url })).length, 1);
    assert.equal(
      (await member.notifications.list({})).notifications[0]?.comment,
      null,
    );
    const before = await count(member);
    await owner.comment.create({
      ...reply,
      parentId: response.id,
      text: "After revocation",
    });
    assert.equal(await count(member), before);
    const [decline] = await outside.sharing.incoming();
    assert(decline);
    await outside.sharing.respond({ id: decline.id, accept: false });
    await assert.rejects(
      outside.sharing.respond({ id: decline.id, accept: true }),
    );
    assert.equal((await owner.sharing.access(link)).invitations.length, 1);
    await owner.sharing.revoke({ id: view.id });
    await assert.rejects(viewer.links.getById(link));
    await assert.rejects(owner.sharing.send(share));
    const redacted = await viewer.notifications.get({ id: forwarded.id });
    assert.equal(redacted.comment, null);
    assert.equal(redacted.sender, null);
    const revoked = await viewer.notifications.get({ id: sentArticle.id });
    assert.equal(revoked.sender, null);
    assert.equal(revoked.article, null);
    assert.equal(revoked.comment, null);
    await owner.sharing.invite({
      ...invite,
      email: sam.email,
      focusId: nested.id,
    });
    const [reinvite] = await viewer.sharing.incoming();
    assert(reinvite);
    await owner.links.delete(link);
    assert.equal((await viewer.sharing.incoming()).length, 0);
    await assert.rejects(
      viewer.sharing.respond({ id: reinvite.id, accept: true }),
    );
  },
);

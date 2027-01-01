// Run on a migrated, disposable local Postgres database.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import Pusher from "pusher";
import { env } from "~/env";
import { fingerprint } from "~/lib/page";
import { createCaller } from "~/server/api/root";
import { db } from "~/server/db";

const local =
  env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(env.DATABASE_URL).hostname,
  );

void test(
  "The extension's page list and lookups stay inside each reader's access",
  { skip: !local },
  async (t) => {
    t.mock.method(Pusher.prototype, "trigger", async () => ({}));
    const prefix = randomUUID();
    const person = (name: string) => ({
      id: prefix + name,
      name,
      email: prefix + name + "@example.test",
    });
    const owner = person("owner");
    const guest = person("guest");
    const member = person("member");
    const pending = person("pending");
    const stranger = person("stranger");
    const users = [owner, guest, member, pending, stranger];
    const ids = users.map((u) => u.id);
    await db.user.createMany({ data: users });
    t.after(async () => {
      await db.comment.deleteMany({ where: { authorId: { in: ids } } });
      await db.user.deleteMany({ where: { id: { in: ids } } });
      await db.$disconnect();
    });
    const caller = (user?: { id: string; email?: string }, reader?: string) =>
      createCaller({
        db,
        headers: new Headers(reader ? { "x-reader": reader } : {}),
        session: user ? { user, expires: "2099-01-01" } : null,
      });
    const link = (url: string, ownerId = owner.id, minutes = 0) =>
      db.link.create({
        data: { url, ownerId, createdAt: new Date(minutes * 60_000) },
      });
    const site = `https://${prefix}.example.com`;
    const tracked = await link(site + "/story?utm_source=a&id=1", owner.id, 1);
    const exact = await link(site + "/story?id=1", owner.id, 0);
    const other = await link(site + "/story?id=2");
    const wide = await link(`https://${prefix}.example。com/wide`);
    await link("not a url");
    const collection = await db.collection.create({
      data: {
        name: "Club",
        visibility: "SHARED",
        ownerId: owner.id,
        links: { create: { linkId: other.id } },
      },
    });
    const acceptedAt = new Date();
    const grant = { role: "COMMENT", acceptedAt };
    const direct = await db.linkInvitation.create({
      data: { ...grant, linkId: tracked.id, inviteeEmail: guest.email },
    });
    await db.invitation.create({
      data: {
        ...grant,
        collectionId: collection.id,
        inviteeEmail: member.email,
      },
    });
    await db.linkInvitation.create({
      data: { linkId: tracked.id, role: "VIEW", inviteeEmail: pending.email },
    });
    await db.invitation.create({
      data: {
        collectionId: collection.id,
        role: "VIEW",
        inviteeEmail: pending.email,
      },
    });

    const story = await fingerprint(exact.url);
    const second = await fingerprint(other.url);
    const pagesOf = async (user: typeof owner) => {
      const result = await caller(user).links.fingerprints();
      assert.equal(result.reader, user.id);
      return result.pages.sort();
    };
    assert.deepEqual(
      await pagesOf(owner),
      [story, second, await fingerprint(wide.url)].sort(),
    );
    assert.deepEqual(await pagesOf(guest), [story]);
    assert.deepEqual(await pagesOf(member), [second]);
    assert.deepEqual(await pagesOf(pending), []);
    assert.deepEqual(await pagesOf(stranger), []);
    await assert.rejects(caller().links.fingerprints(), {
      code: "UNAUTHORIZED",
    });

    const find = async (user: typeof owner, url: string, variants = true) =>
      (await caller(user).links.forPage({ url, variants })).map((l) => l.id);
    // The exact copy comes first, although the other one is newer.
    assert.deepEqual(await find(owner, exact.url), [exact.id, tracked.id]);
    assert.deepEqual(await find(owner, tracked.url), [tracked.id, exact.id]);
    // Released clippers keep matching the exact address only.
    assert.deepEqual(await find(owner, exact.url, false), [exact.id]);
    assert.deepEqual(await find(guest, exact.url), [tracked.id]);
    assert.deepEqual(await find(stranger, exact.url), []);
    assert.deepEqual(await find(pending, exact.url), []);
    assert.deepEqual(
      await find(owner, `https://${prefix}.example.com/wide#top`),
      [wide.id],
    );

    // Unread comments are the reader's own, and only what they open is cleared.
    const author = caller(owner);
    const first = await author.comment.create({
      linkId: tracked.id,
      text: "One",
    });
    const next = await author.comment.create({
      linkId: tracked.id,
      text: "Two",
    });
    const unread = async (user: typeof owner) =>
      (
        await caller(user).links.forPage({ url: exact.url, variants: true })
      ).flatMap((l) => l.unread.filter((c) => c.counts).map((c) => c.id));
    assert.deepEqual((await unread(guest)).sort(), [first.id, next.id].sort());
    assert.deepEqual(await unread(owner), []);
    const opened = { commentIds: [first.id] };
    await caller(stranger).notifications.markDiscussionRead(opened);
    assert.equal((await unread(guest)).length, 2);
    await caller(guest).notifications.markDiscussionRead(opened);
    assert.deepEqual(await unread(guest), [next.id]);

    // A bare passage and a pointer to an old comment have Inbox messages to
    // clear, but they aren't unread comments.
    const bare = await author.comment.create({
      linkId: tracked.id,
      text: "",
      quote: "A passage",
    });
    await db.notification.create({
      data: {
        userId: guest.id,
        entityId: first.id,
        type: "DISCUSSION_SHARED",
      },
    });
    const targets = async () =>
      (await caller(guest).links.forPage({ url: exact.url, variants: true }))
        .flatMap((l) => l.unread.map((c) => c.id))
        .sort();
    assert.deepEqual(await unread(guest), [next.id]);
    assert.deepEqual(await targets(), [bare.id, first.id, next.id].sort());
    await caller(guest).notifications.markDiscussionRead({
      commentIds: [bare.id, first.id],
    });
    assert.deepEqual(await targets(), [next.id]);

    // A request prepared for one reader fails when another is signed in.
    const reply = { linkId: tracked.id, text: "Wrong account" };
    await assert.rejects(caller(guest, owner.id).comment.create(reply), {
      code: "PRECONDITION_FAILED",
    });
    assert.ok(await caller(guest, guest.id).links.fingerprints());

    await db.linkInvitation.delete({ where: { id: direct.id } });
    assert.deepEqual(await pagesOf(guest), []);
    assert.deepEqual(await find(guest, exact.url), []);
  },
);

// Run against a migrated, local, disposable Postgres database with NODE_ENV=test.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { TRPCError } from "@trpc/server";
import Pusher from "pusher";
import { createCaller } from "~/server/api/root";
import { db } from "~/server/db";
import { env } from "~/env";

const local =
  env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(env.DATABASE_URL).hostname,
  );

void test(
  "Saved pages, highlights and Inbox share one access boundary",
  { skip: !local },
  async (t) => {
    t.mock.method(Pusher.prototype, "trigger", async () => ({}));
    const prefix = randomUUID();
    const users = ["reader", "guest", "other"].map((name) => ({
      id: prefix + name,
      email: prefix + name + "@example.test",
    }));
    const [reader, guest, other] = users;
    assert(reader && guest && other);
    await db.user.createMany({ data: users });
    t.after(async () => {
      await db.comment.deleteMany({
        where: { authorId: { in: users.map((u) => u.id) } },
      });
      await db.user.deleteMany({
        where: { id: { in: users.map((u) => u.id) } },
      });
      await db.$disconnect();
    });
    const caller = (user: { id: string; email?: string }) =>
      createCaller({
        headers: new Headers(),
        db,
        session: { user, expires: "2099-01-01" },
      });
    const owner = caller(reader);
    const member = caller(guest);
    const stranger = caller(other);
    const anonymous = createCaller({
      headers: new Headers(),
      db,
      session: null,
    });
    await assert.rejects(anonymous.links.library({}), { code: "UNAUTHORIZED" });
    await assert.rejects(anonymous.notifications.get({ id: "any" }), {
      code: "UNAUTHORIZED",
    });
    const collection = await owner.collections.create({
      name: "Workshop",
      visibility: "SHARED",
    });
    const folder = await owner.collections.create({ name: "Private" });
    const second = await owner.collections.create({
      name: "Book club",
      visibility: "SHARED",
    });
    // Concurrent invites to separate collections must both commit.
    const [invite, decline] = await Promise.all([
      owner.collections.invite({
        collectionId: collection.id,
        email: guest.email,
        role: "VIEW",
      }),
      owner.collections.invite({
        collectionId: second.id,
        email: other.email,
        role: "COMMENT",
      }),
    ]);
    await assert.rejects(
      stranger.collections.respond({ id: invite.id, accept: true }),
    );
    await assert.rejects(stranger.collections.revoke({ id: invite.id }));
    await assert.rejects(
      owner.collections.invite({
        collectionId: folder.id,
        email: other.email,
        role: "COMMENT",
      }),
    );
    await assert.rejects(
      member.collections.invite({
        collectionId: collection.id,
        email: other.email,
        role: "COMMENT",
      }),
    );
    await stranger.collections.respond({ id: decline.id, accept: false });
    assert.equal((await stranger.collections.incoming()).length, 0);
    assert.equal((await member.collections.incoming())[0]?.id, invite.id);
    const a = await owner.links.create({
      url: "http://127.0.0.1/reading",
      title: "Reading",
      tags: ["my tag", "my tag"],
      collectionIds: [collection.id, folder.id],
    });
    const b = await owner.links.create({
      url: "http://127.0.0.1/notes",
      title: "Notes",
    });
    assert.equal((await owner.links.save({ url: b.url })).id, b.id);
    await assert.rejects(owner.links.create({ url: b.url }));
    assert.equal(
      await stranger.links.getByUrl({ url: b.url, optional: true }),
      null,
    );
    await assert.rejects(owner.links.create({ url: "javascript:alert(1)" }));
    await assert.rejects(
      owner.links.create({ url: "https://user:token@example.test/" }),
    );
    const quote = await owner.comment.create({
      linkId: a.id,
      text: "",
      quote: "A selected passage",
      rangeSelector: "{}",
    });
    const reply = {
      linkId: a.id,
      parentId: quote.id,
      text: "An interesting detail",
    };
    await assert.rejects(member.links.getById({ id: a.id }));
    await assert.rejects(member.comment.create(reply));
    await assert.rejects(owner.comment.create({ ...reply, linkId: b.id }));
    await assert.rejects(stranger.links.archive({ id: a.id, archived: true }));
    await assert.rejects(
      stranger.links.create({
        url: "http://127.0.0.1/shared",
        collectionIds: [folder.id],
      }),
    );
    assert.equal((await stranger.links.library({})).total, 0);
    await member.collections.respond({ id: invite.id, accept: true });
    await assert.rejects(
      owner.collections.update({ id: collection.id, visibility: "PRIVATE" }),
    );
    const visible = await member.links.getById({ id: a.id });
    assert.equal(visible.tags.length, 0);
    assert.deepEqual(
      visible.collections.map((row) => row.collection.name),
      ["Workshop"],
    );
    assert.equal((await member.links.library({ scope: "shared" })).total, 1);
    assert.equal(
      (await member.links.library({ scope: "all", search: "my tag" })).total,
      0,
    );
    assert.equal(
      (await member.links.library({ scope: "all", search: "selected passage" }))
        .total,
      1,
    );
    assert.equal(visible._count.comments, 0);
    assert.equal((await member.comment.highlights({})).total, 1);
    assert.equal(
      (await caller({ id: other.id }).comment.highlights({})).total,
      0,
    );
    await assert.rejects(member.comment.create(reply));
    await owner.collections.revoke({ id: invite.id });
    await assert.rejects(member.links.getById({ id: a.id }));
    const reinvite = () =>
      owner.collections.invite({
        collectionId: collection.id,
        email: guest.email,
        role: "COMMENT",
      });
    const attempts = await Promise.allSettled([reinvite(), reinvite()]);
    const sent = attempts.find((r) => r.status === "fulfilled");
    const duplicate = attempts.find((r) => r.status === "rejected");
    assert(sent && duplicate?.reason instanceof TRPCError);
    assert.equal(duplicate.reason.code, "CONFLICT");
    await member.collections.respond({ id: sent.value.id, accept: true });
    const message = await member.comment.create(reply);
    await owner.comment.create({
      ...reply,
      parentId: message.id,
      text: "Thanks",
    });
    assert.equal((await owner.notifications.count()).count, 1);
    const [notice] = (await owner.notifications.list({ onlyUnread: true }))
      .notifications;
    assert(notice);
    assert.equal(notice.comment?.text, reply.text);
    await assert.rejects(stranger.notifications.get({ id: notice.id }));
    await assert.rejects(member.notifications.markAsRead({ id: notice.id }));
    await owner.notifications.markAsRead({ id: notice.id });
    assert.equal((await owner.notifications.count()).count, 0);
    await owner.notifications.markAsRead({ id: notice.id, isRead: false });
    const { ids } = await owner.notifications.markAllAsRead();
    assert.deepEqual(ids, [notice.id]);
    await owner.notifications.restoreUnread({ ids });
    assert.equal((await owner.notifications.count()).count, 1);
    await owner.links.archive({ id: a.id, archived: true });
    assert.equal((await owner.links.library({})).total, 1);
    assert.equal(
      (
        await owner.links.library({
          scope: "archive",
          tag: (await owner.links.getById({ id: a.id })).tags[0]?.tag.id,
        })
      ).items[0]?.id,
      a.id,
    );
    const feed = await owner.comment.highlights({});
    assert.equal(feed.items[0]?.quote, quote.quote);
    assert.equal(feed.replies.length, 2);
    await owner.links.archive({ id: a.id, archived: false });
    assert.equal(
      (await owner.links.library({ search: "interesting detail" })).items[0]
        ?.id,
      a.id,
    );
    await owner.links.update({ id: a.id, collectionIds: [], tags: [] });
    const empty = await owner.links.getById({ id: a.id });
    assert.deepEqual([empty.tags.length, empty.collections.length], [0, 0]);
    assert.equal(
      (await member.notifications.list({})).notifications[0]?.comment,
      null,
    );
    await assert.rejects(member.comment.getByLinkId({ linkId: a.id }));
    const old = await owner.comment.create({
      linkId: b.id,
      text: "Older highlight",
      rangeSelector: "{}",
    });
    const legacy = await owner.comment.highlights({ search: "older" });
    assert.equal(legacy.items[0]?.id, old.id);
    assert.equal(legacy.items[0]?.quote, null);
    const plain = await owner.comment.create({
      linkId: a.id,
      text: "Plain page note",
    });
    assert.ok(plain.id);
    assert.equal((await owner.comment.highlights({})).total, 2);
    await assert.rejects(stranger.links.delete({ id: a.id }));
    await owner.links.delete({ id: a.id });
    assert.equal((await owner.comment.highlights({})).total, 1);

    // Check that each feed includes its cursor once and only on the next page.
    const rows = Array.from({ length: 30 }, (_, i) => ({
      ownerId: reader.id,
      url: b.url + i,
    }));
    await db.link.createMany({ data: rows });
    await db.comment.createMany({
      data: rows.slice(0, 15).map(({ url }) => ({
        linkId: b.id,
        authorId: reader.id,
        text: "",
        quote: url,
      })),
    });
    for (const feed of [owner.links.library, owner.comment.highlights]) {
      const first = await feed({});
      assert.equal(first.items.length, first.total - 1);
      assert.ok(first.nextCursor);
      assert.ok(first.items.every((item) => item.id !== first.nextCursor));
      const last = await feed({ cursor: first.nextCursor });
      assert.deepEqual(
        last.items.map((item) => item.id),
        [first.nextCursor],
      );
      assert.equal(last.nextCursor, undefined);
    }

    await db.notification.create({
      data: {
        userId: reader.id,
        entityId: old.id,
        type: "NEW_COMMENT",
        createdAt: new Date(notice.createdAt.getTime() + 1),
      },
    });
    const inbox = await owner.notifications.list({ limit: 1 });
    assert.equal(inbox.notifications[0]?.comment?.id, old.id);
    assert.equal(inbox.nextCursor, notice.id);
    const next = await owner.notifications.list({ cursor: inbox.nextCursor });
    assert.equal(next.notifications[0]?.id, notice.id);
    assert.equal(next.notifications[0]?.comment, null);
    assert.equal(next.nextCursor, undefined);
  },
);

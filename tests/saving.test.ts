// Run against a migrated, local, disposable Postgres database with NODE_ENV=test.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import Pusher from "pusher";
import { createCaller } from "~/server/api/root";
import { db } from "~/server/db";
import { env } from "~/env";

const local =
  env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(env.DATABASE_URL).hostname,
  );

// Reads pass and writes wait, so both calls have looked for the page before
// either can save it.
async function together<T>(calls: () => Promise<T>[]) {
  const pending = await db.$transaction(
    async (tx) => {
      await tx.$executeRaw`LOCK TABLE "Link" IN SHARE MODE`;
      const running = Promise.allSettled(calls());
      for (let waiting = 0; waiting < 2; ) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        const [row] = await tx.$queryRaw<{ count: number }[]>`
          SELECT count(*)::int AS count FROM pg_locks WHERE NOT granted`;
        waiting = row?.count ?? 0;
      }
      return { running };
    },
    { timeout: 10_000 },
  );
  return pending.running;
}

void test(
  "A page sent twice from the clipper is saved once",
  { skip: !local },
  async (t) => {
    t.mock.method(Pusher.prototype, "trigger", async () => ({}));
    const prefix = randomUUID();
    const user = { id: prefix, email: prefix + "@example.test" };
    await db.user.create({ data: user });
    t.after(async () => {
      await db.user.delete({ where: { id: user.id } });
      await db.$disconnect();
    });
    const reader = createCaller({
      headers: new Headers(),
      db,
      session: { user, expires: "2099-01-01" },
    });
    const page = (path: string) => `http://127.0.0.1/${prefix}/${path}`;
    const saved = (path: string) =>
      db.link.findMany({
        where: { ownerId: user.id, url: { startsWith: page(path) } },
        select: { id: true, collections: { select: { collectionId: true } } },
      });
    const addresses = (path: string) => [
      page(path) + "#first",
      page(path) + "?utm_source=mail#second",
    ];

    const saves = await together(() =>
      addresses("save").map((url) =>
        reader.links.save({ url, variants: true, privateOnly: true }),
      ),
    );
    const ids = saves.map((s) => s.status === "fulfilled" && s.value.id);
    const [link, ...others] = await saved("save");
    assert(link);
    assert.deepEqual(others, []);
    assert.deepEqual(ids, [link.id, link.id]);

    const created = await together(() =>
      addresses("create").map((url) =>
        reader.links.create({ url, variants: true }),
      ),
    );
    assert.deepEqual(created.map((c) => c.status).sort(), [
      "fulfilled",
      "rejected",
    ]);
    const refused = created.find((c) => c.status === "rejected");
    assert.equal((refused?.reason as { code: string }).code, "CONFLICT");
    assert.equal((await saved("create")).length, 1);

    // Other callers still keep addresses with different anchors apart.
    for (const url of addresses("web")) await reader.links.save({ url });
    assert.equal((await saved("web")).length, 2);

    // A private draft never puts the page in a collection others can read.
    const folder = await reader.collections.create({ name: "Private" });
    const draft = {
      url: page("folder"),
      collectionId: folder.id,
      privateOnly: true,
    };
    const visibility = (visibility: string) =>
      db.collection.update({ where: { id: folder.id }, data: { visibility } });
    await visibility("SHARED");
    await assert.rejects(reader.links.save(draft));
    assert.deepEqual(await saved("folder"), []);
    await visibility("PRIVATE");
    await reader.links.save(draft);
    assert.deepEqual(
      (await saved("folder")).map((l) => l.collections),
      [[{ collectionId: folder.id }]],
    );
  },
);

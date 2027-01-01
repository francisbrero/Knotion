import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import Pusher from "pusher";

const local =
  process.env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.DATABASE_URL ?? "https://example.test").hostname,
  );

void test("friend invitations", { skip: !local }, async (t) => {
  // Load the server after setting isolated credentials. No test can send mail.
  process.env.NEXTAUTH_URL = "https://reading.example.test";
  process.env.RESEND_API_KEY = "stub-key";
  process.env.INVITE_EMAIL_FROM = "sender@example.test";
  const requests: Request[] = [];
  const statuses: number[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push(new Request(input, init));
      return new Response("{}", { status: statuses.shift() ?? 200 });
    },
  );
  const events = t.mock.method(Pusher.prototype, "trigger", async () => ({}));
  // A run across an hour boundary must test a single delivery window.
  const now = Date.now();
  t.mock.method(Date, "now", () => now);
  const { db } = await import("~/server/db");
  const { createCaller } = await import("~/server/api/root");
  type Database = typeof db;
  const ids: string[] = [];
  t.after(async () => {
    await db.comment.deleteMany({ where: { authorId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  });
  const address = () => randomUUID() + "@example.test";
  async function reader(email = address(), name = "Alice") {
    const user = { id: randomUUID(), name, email };
    ids.push(user.id);
    await db.user.create({ data: user });
    const as = (
      database: Database = db,
      afterResponse?: (task: () => Promise<void>) => void,
    ) =>
      createCaller({
        db: database,
        headers: new Headers({ host: "malicious.test" }),
        session: { user, expires: "2099-01-01" },
        afterResponse,
      });
    return { ...user, as, api: as() };
  }
  type Reader = Awaited<ReturnType<typeof reader>>;
  const rows = (inviteeEmail: string) =>
    db.friendInvitation.count({ where: { inviteeEmail } });
  // The number of emails sent to one address.
  async function sent(email: string) {
    const bodies = await Promise.all(requests.map((r) => r.clone().text()));
    return bodies.filter((body) => body.includes(email)).length;
  }
  async function inviteToCollection({ api }: Reader, email: string) {
    const { id: collectionId } = await api.collections.create({
      name: randomUUID(),
      visibility: "SHARED",
    });
    await api.collections.invite({ collectionId, email, role: "VIEW" });
  }

  await t.test(
    "the email links to sign-in and holds nothing private",
    async () => {
      const alice = await reader(
        undefined,
        "<script>Untrusted</script>\nhttps://bad.test",
      );
      const { id: linkId } = await alice.api.links.create({
        url: "http://127.0.0.1/secret",
        title: "Secret article",
      });
      await alice.api.comment.create({
        linkId,
        text: "Secret note",
        quote: "Secret passage",
      });
      const email = address();
      await alice.api.sharing.inviteFriend({
        email: "  " + email.toUpperCase() + " ",
      });
      const request = requests.at(-1);
      assert(request);
      const body = await request.clone().text();
      const mail = JSON.parse(body) as Record<string, string>;
      assert.deepEqual(mail.to, [email]);
      assert.equal(mail.subject, "Join me on HighlightClub");
      assert(
        mail.text?.includes("A reader invited you to join HighlightClub."),
      );
      assert.deepEqual(body.match(/https?:[^"\\\s]+/g), [
        "https://reading.example.test/",
        "https://reading.example.test/",
      ]);
      assert(!/Secret|malicious|Untrusted|bad\.test|stub-key/i.test(body));
      await assert.rejects(
        alice.api.sharing.inviteFriend({ email: alice.email.toUpperCase() }),
        { code: "BAD_REQUEST" },
      );
    },
  );

  await t.test("one reader emails an address once", async () => {
    const [alice, carol] = [await reader(), await reader()];
    const email = address();
    await Promise.all([
      alice.api.sharing.inviteFriend({ email }),
      alice.api.sharing.inviteFriend({ email: email.toUpperCase() }),
    ]);
    await alice.api.sharing.inviteFriend({ email });
    assert.equal(await sent(email), 1);
    await carol.api.sharing.inviteFriend({ email });
    assert.equal(await sent(email), 2);
  });

  await t.test("an account is invisible to the inviter", async () => {
    const member = await reader(randomUUID() + "-Member@example.test");
    const before = events.mock.callCount();
    async function invite(email: string) {
      const alice = await reader();
      let queries = 0;
      const counted = db.$extends({
        query: {
          $allOperations({ args, query }) {
            queries++;
            return query(args);
          },
        },
      }) as unknown as Database;
      const jobs: (() => Promise<void>)[] = [];
      const api = alice.as(counted, (task) => jobs.push(task));
      const response = await api.sharing.inviteFriend({ email });
      // Nothing that depends on the address may run before the response.
      assert.equal(queries, 0);
      assert.equal(jobs.length, 1);
      await jobs[0]?.();
      assert(queries > 0);
      // The sender has 29 emails left, whoever the friend is.
      const start = requests.length;
      for (let i = 0; i < 30; i++) await inviteToCollection(alice, address());
      return { response, left: requests.length - start };
    }
    const fresh = address();
    const unknown = await invite(fresh);
    assert.equal(unknown.left, 29);
    assert.deepEqual(await invite(member.email.toLowerCase()), unknown);
    assert.equal(await sent(fresh), 1);
    assert.equal(await sent(member.email.toLowerCase()), 0);
    assert.equal(await rows(member.email.toLowerCase()), 0);
    assert.deepEqual(await member.api.sharing.incoming(), []);
    assert.equal((await member.api.notifications.count()).count, 0);
    const channels = events.mock.calls
      .slice(before)
      .flatMap((call) => call.arguments as unknown[]);
    assert(!JSON.stringify(channels).includes(member.id));
  });

  await t.test("limits are shared with the other invitations", async () => {
    const email = address();
    for (let i = 0; i < 4; i++) await inviteToCollection(await reader(), email);
    await (await reader()).api.sharing.inviteFriend({ email });
    assert.equal(await sent(email), 5);
    await inviteToCollection(await reader(), email);
    assert.equal(await sent(email), 5);
    // A blocked invitation can be sent later, so it must not count as sent.
    const late = await reader();
    await late.api.sharing.inviteFriend({ email });
    assert.equal(await sent(email), 5);
    assert.equal(
      await db.friendInvitation.count({ where: { inviterId: late.id } }),
      0,
    );

    const busy = await reader();
    for (let i = 0; i < 30; i++) await inviteToCollection(busy, address());
    const blocked = address();
    await busy.api.sharing.inviteFriend({ email: blocked });
    assert.equal(await sent(blocked), 0);
    assert.equal(await rows(blocked), 0);
  });

  await t.test(
    "only an email that can't have been sent is retried",
    async () => {
      const alice = await reader();
      const invite = (email: string) =>
        alice.api.sharing.inviteFriend({ email });
      const refused = address();
      statuses.push(422);
      await invite(refused);
      assert.equal(await sent(refused), 1);
      await invite(refused);
      assert.equal(await sent(refused), 2);

      for (const answers of [
        [503, 422],
        [409, 409, 409],
      ]) {
        const email = address();
        const start = requests.length;
        statuses.push(...answers);
        await invite(email);
        const tries = requests.slice(start);
        assert.equal(tries.length, answers.length);
        const keys = tries.map((r) => r.headers.get("idempotency-key"));
        assert(keys[0]?.startsWith("knotion-invite-"));
        assert.equal(new Set(keys).size, 1);
        const bodies = await Promise.all(tries.map((r) => r.clone().text()));
        assert.equal(new Set(bodies).size, 1);
        await invite(email);
        assert.equal(requests.length, start + answers.length);
      }

      // The sender's limit is counted first, then the address is claimed, then
      // the recipient's limit fails.
      const email = address();
      let upserts = 0;
      let claimed = 0;
      const failing = db.$extends({
        query: {
          invitationEmailLimit: {
            async upsert({ args, query }) {
              if (++upserts < 2) return query(args);
              claimed = await rows(email);
              throw new Error("Database unavailable");
            },
          },
        },
      }) as unknown as Database;
      await alice.as(failing).sharing.inviteFriend({ email });
      assert.equal(claimed, 1);
      assert.equal(await sent(email), 0);
      assert.equal(await rows(email), 0);
      await invite(email);
      assert.equal(await sent(email), 1);
    },
  );

  await t.test("joining gives neither reader access to the other", async () => {
    async function shelve({ api }: Reader) {
      const { id: linkId } = await api.links.create({
        url: "http://127.0.0.1/" + randomUUID(),
      });
      await api.comment.create({ linkId, text: "Private note" });
      const { id: collectionId } = await api.collections.create({
        name: randomUUID(),
      });
      await api.collections.addLink({ linkId, collectionId });
      return { linkId, collectionId };
    }
    const alice = await reader();
    const email = address();
    const before = await shelve(alice);
    await alice.api.sharing.inviteFriend({ email });
    const bob = await reader(email, "Bob");
    for (const [{ api }, { linkId, collectionId }] of [
      [bob, before],
      [bob, await shelve(alice)],
      [alice, await shelve(bob)],
    ] as const) {
      await assert.rejects(api.links.getById({ id: linkId }));
      await assert.rejects(api.collections.getById({ id: collectionId }));
      await assert.rejects(api.comment.getByLinkId({ linkId }));
      await assert.rejects(api.comment.create({ linkId, text: "Hi" }));
      assert.equal((await api.links.library({ scope: "shared" })).total, 0);
      assert.deepEqual(await api.sharing.incoming(), []);
      assert.deepEqual(await api.collections.incoming(), []);
      assert.equal((await api.notifications.count()).count, 0);
    }
  });
});

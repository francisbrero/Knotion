import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import Pusher from "pusher";

const local =
  process.env.NODE_ENV === "test" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.DATABASE_URL ?? "https://example.test").hostname,
  );

void test(
  "invitation email is private, bounded and independent of access",
  { skip: !local },
  async (t) => {
    // Load the server after setting isolated credentials. No test can send mail.
    process.env.NEXTAUTH_URL = "https://reading.example.test";
    process.env.RESEND_API_KEY = "stub-key";
    process.env.INVITE_EMAIL_FROM = "sender@example.test";
    const requests: Request[] = [];
    let status = 503;
    let onRequest: (() => Promise<void>) | undefined;
    t.mock.method(
      globalThis,
      "fetch",
      async (input: RequestInfo | URL, init?: RequestInit) => {
        requests.push(new Request(input, init));
        const response = new Response("{}", { status });
        status = 200;
        await onRequest?.();
        return response;
      },
    );
    t.mock.method(Pusher.prototype, "trigger", async () => ({}));
    const { db } = await import("~/server/db");
    const { createCaller } = await import("~/server/api/root");
    const prefix = randomUUID();
    const owner = {
      id: prefix + "-a",
      name: "<script>Untrusted</script>\nhttps://bad.test",
      email: prefix + "-a@example.test",
    };
    const member = { id: prefix + "-b", email: prefix + "-B@example.test" };
    const ids = [owner.id, member.id];
    await db.user.createMany({ data: [owner, member] });
    t.after(async () => {
      await db.user.deleteMany({ where: { id: { in: ids } } });
      await db.$disconnect();
    });
    function caller(
      user: { id: string; email: string },
      afterResponse?: (callback: () => Promise<void>) => void,
    ) {
      return createCaller({
        db,
        headers: new Headers({ host: "malicious.test" }),
        session: { user, expires: "2099-01-01" },
        afterResponse,
      });
    }
    const api = caller(owner);
    const stranger = caller(member);
    assert.equal(await api.sharing.emailEnabled(), true);
    const { id: linkId } = await db.link.create({
      data: {
        ownerId: owner.id,
        title: "Secret article",
        url: "https://secret.example.test",
      },
    });
    const { id: collectionId } = await api.collections.create({
      name: "Secret club",
      visibility: "SHARED",
    });
    const email = prefix + "-invite@example.test";
    const invite = {
      linkId,
      email,
      role: "COMMENT" as const,
      message: "Secret invitation",
    };
    const collection = { collectionId, email, role: "VIEW" as const };
    // A run across an hour boundary must test a single delivery window.
    const now = Date.now();
    t.mock.method(Date, "now", () => now);
    await assert.rejects(stranger.sharing.invite(invite));
    await assert.rejects(api.sharing.invite({ ...invite, focusId: "missing" }));
    await assert.rejects(api.sharing.invite({ ...invite, email: owner.email }));
    await assert.rejects(stranger.collections.invite(collection));
    await api.sharing.invite({ ...invite, email: member.email.toLowerCase() });
    await api.collections.invite({
      ...collection,
      email: member.email.toLowerCase(),
    });
    assert.equal(requests.length, 0);

    const outcomes = await Promise.allSettled([
      api.sharing.invite(invite),
      api.sharing.invite({
        ...invite,
        email: "  " + email.toUpperCase() + " ",
      }),
    ]);
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
    const row = await db.linkInvitation.findFirstOrThrow({
      where: { linkId, inviteeEmail: email },
    });
    // 503 then 200, same invitation and request for both tries.
    const [initial, retry] = requests;
    assert(initial && retry);
    assert.equal(requests.length, 2);
    const body = await initial.text();
    assert.equal(body, await retry.text());
    assert.equal(initial.url, "https://api.resend.com/emails");
    assert.equal(initial.headers.get("authorization"), "Bearer stub-key");
    assert.equal(
      initial.headers.get("idempotency-key"),
      "knotion-invite-" + row.id,
    );
    assert.equal(
      initial.headers.get("idempotency-key"),
      retry.headers.get("idempotency-key"),
    );
    assert(body.includes("https://reading.example.test/invite/" + row.id));
    assert(!/Secret|malicious|Untrusted|bad\.test|stub-key/i.test(body));
    assert.deepEqual((JSON.parse(body) as { to: string[] }).to, [email]);
    await api.sharing.changeRole({ id: row.id, role: "VIEW" });
    await assert.rejects(api.sharing.invite(invite));
    assert.equal(requests.length, 2);

    // A permanent provider error must not roll back a saved invitation.
    status = 422;
    const failed = await api.collections.invite(collection);
    assert.equal(requests.length, 3);
    assert.equal(
      (await db.invitation.findUniqueOrThrow({ where: { id: failed.id } }))
        .acceptedAt,
      null,
    );
    await api.collections.revoke({ id: failed.id });
    const jobs: (() => Promise<void>)[] = [];
    const deferred = caller(owner, (task) => jobs.push(task));
    const queued = await deferred.collections.invite(collection);
    assert.equal(jobs.length, 1);
    assert.equal(requests.length, 3);
    await api.collections.revoke({ id: queued.id });
    await jobs[0]?.();
    assert.equal(requests.length, 3);

    // Revocation and a switch between article and collection do not reset
    // the destination's cap. The last in-app invitation still works.
    for (let i = 0; i < 4; i++) {
      const pending = await api.collections.invite(collection);
      if (i < 3) await api.collections.revoke({ id: pending.id });
    }
    assert.equal(requests.length, 6);
    assert.equal(
      await db.invitation.count({
        where: { collectionId, inviteeEmail: email },
      }),
      1,
    );

    // A retry should stop if a pending invitation was revoked while the
    // provider was processing the first request.
    const cancelled = await deferred.collections.invite({
      ...collection,
      email: prefix + "-cancelled@example.test",
    });
    status = 503;
    onRequest = async () => {
      await api.collections.revoke({ id: cancelled.id });
      onRequest = undefined;
    };
    await jobs[1]?.();
    assert.equal(requests.length, 7);
  },
);

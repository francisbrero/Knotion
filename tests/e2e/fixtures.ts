import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import pg, { type Notification } from "pg";
export { expect };

export const test = base.extend<{
  db: PrismaClient;
  guest: { page: Page; email: string; id: string };
}>({
  baseURL: async ({}, provide) => {
    await provide(process.env.NEXTAUTH_URL);
  },
  db: async ({}, provide) => {
    const url = new URL(process.env.DATABASE_URL ?? "");
    expect(url.hostname).toBe("127.0.0.1");
    const db = new PrismaClient({ datasourceUrl: url.href });
    await provide(db);
    await db.$disconnect();
  },
  guest: async ({ browser, baseURL, db }, provide) => {
    const page = await browser.newPage({ baseURL });
    await isolate(page.context());
    const guest = await signIn(page.context(), db, "Bob");
    await provide({ page, ...guest });
    await page.close();
  },
  context: async ({ context }, provide) => {
    await isolate(context);
    await provide(context);
  },
});

// Each reader has a real NextAuth session and an independent cookie jar.
export async function signIn(
  context: BrowserContext,
  db: PrismaClient,
  name = "Alice",
) {
  const sessionToken = randomUUID();
  const email = `${randomUUID()}@example.test`;
  const user = await db.user.create({
    data: {
      name,
      email,
      sessions: {
        create: { sessionToken, expires: new Date(Date.now() + 3_600_000) },
      },
    },
  });
  await context.addCookies([
    {
      url: process.env.NEXTAUTH_URL,
      name: "next-auth.session-token",
      value: sessionToken,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  return { id: user.id, email };
}

export async function isolate(context: BrowserContext) {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === process.env.NEXTAUTH_URL ||
      url.protocol === "chrome-extension:"
      ? route.continue()
      : route.abort();
  });
  await context.routeWebSocket("**/*", () => undefined);
}

// Subscribe using the browser client's actual channels, forwarding server
// events from services.js only to participants in live collaboration tests.
export async function liveUpdates(context: BrowserContext) {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("LISTEN pusher");
  context.on("close", () => void client.end());
  const channels = new Set<string>();
  await context.routeWebSocket(/pusher\.com\//, (ws) => {
    const send = (event: string, data: string, channel?: string) =>
      ws.send(JSON.stringify({ event, data, channel }));
    ws.onMessage((raw) => {
      const { event, data } = JSON.parse(raw.toString()) as {
        event: string;
        data: { channel: string; auth?: string };
      };
      if (event === "pusher:subscribe") {
        expect(data.channel).toMatch(/^private-user-/);
        expect(data.auth).toMatch(/^e2e:/);
        channels.add(data.channel);
        send("pusher_internal:subscription_succeeded", "{}", data.channel);
      } else if (event === "pusher:unsubscribe") channels.delete(data.channel);
    });
    const relay = ({ payload }: Notification) => {
      if (!payload) return;
      const notice = JSON.parse(payload) as {
        name: string;
        data: string;
        channels: string[];
      };
      for (const channel of notice.channels) {
        if (channels.has(channel)) send(notice.name, notice.data, channel);
      }
    };
    client.on("notification", relay);
    ws.onClose(() => client.off("notification", relay));
    send(
      "pusher:connection_established",
      JSON.stringify({ socket_id: "1.2", activity_timeout: 120 }),
    );
  });
  return (name: string) => expect.poll(() => channels.has(name)).toBe(true);
}

export async function googleSignIn(
  page: Page,
  baseURL: string | undefined,
  code: string,
) {
  await page.route("https://auth.example.test/authorize**", (route) => {
    const params = new URL(route.request().url()).searchParams;
    expect(params.get("client_id")).toBe("test-client");
    expect(params.get("redirect_uri")).toBe(
      baseURL + "/api/auth/callback/google",
    );
    expect(params.get("code_challenge_method")).toBe("S256");
    const state = params.get("state");
    if (!state) throw Error("Missing OAuth state");
    const location = new URL("/api/auth/callback/google", baseURL);
    location.search = new URLSearchParams({ code, state }).toString();
    return route.fulfill({
      contentType: "text/html",
      body: `<a href="${location.href}">Approve test sign-in</a>`,
    });
  });
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await page.getByRole("link", { name: "Approve test sign-in" }).click();
}

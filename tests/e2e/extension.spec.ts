import { chromium, type Page, type Worker } from "@playwright/test";
import type { PrismaClient } from "@prisma/client";
import { execFileSync } from "node:child_process";
import { cpSync } from "node:fs";
import { basename } from "node:path";
import { test as base, expect, isolate, liveUpdates, signIn } from "./fixtures";

const url = "http://127.0.0.1/article";
const quote = "A page worth remembering.";
type Box = { x: number; y: number; width: number; height: number };
type Clipper = {
  article: Page;
  worker: Worker;
  // Requests the extension's worker sent to the app, by procedure.
  calls: () => Promise<{ name: string; url: string }[]>;
  // Fire the worker's own alarm, as Chrome does every 15 minutes.
  sync: () => Promise<void>;
  pages: () => Promise<string[]>;
  box: (label: string) => Promise<Box | undefined>;
  press: (label: string) => Promise<void>;
  popupURL: string;
  labels: () => Promise<string[]>;
};

type Recorder = {
  fetch: typeof fetch;
  calls: string[];
  held?: string;
  release?: () => void;
};
declare const chrome: {
  alarms: {
    create: (
      name: string,
      info: { when: number; periodInMinutes: number },
    ) => Promise<void>;
    get: (name: string) => Promise<{ periodInMinutes?: number } | undefined>;
  };
  storage: { local: { get: (key: string) => Promise<{ pages?: string[] }> } };
};
// Two sites with the same text. Only some of their pages are saved.
const isArticle = (address: URL) =>
  ["127.0.0.1", "other.test"].includes(address.hostname) && !address.port;
const MARKER = "Open discussions on this page";

const test = base.extend<{ clipper: Clipper }>({
  clipper: async ({ baseURL }, provide, info) => {
    if (!baseURL) throw Error("Missing test origin");
    // Build for the temporary server without touching the tracked extension/dist.
    cpSync("extension", info.outputPath("extension"), {
      recursive: true,
      filter: (p) => !["dist", "node_modules"].includes(basename(p)),
    });
    cpSync("public/fonts", info.outputPath("public/fonts"), {
      recursive: true,
    });
    for (const file of [
      "src/lib/threads.ts",
      "src/lib/brand.ts",
      "src/lib/page.ts",
    ])
      cpSync(file, info.outputPath(file));
    execFileSync(
      process.execPath,
      [info.outputPath("extension/build.js"), baseURL],
      {
        env: { ...process.env, FORCE_COLOR: undefined },
      },
    );
    const extension = info.outputPath("extension/dist");
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      headless: true,
      args: [
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    });
    try {
      await isolate(context);
      const worker =
        context.serviceWorkers()[0] ??
        (await context.waitForEvent("serviceworker"));
      const popupURL = new URL("popup.html", worker.url()).href;
      // Record the worker's requests, and let a test hold one back.
      await worker.evaluate(() => {
        const scope = globalThis as unknown as Recorder;
        const send = scope.fetch;
        scope.calls = [];
        scope.fetch = async (...args) => {
          const url = new Request(...args).url;
          scope.calls.push(url);
          if (scope.held && url.includes(scope.held))
            await new Promise<void>((resolve) => (scope.release = resolve));
          return send(...args);
        };
      });
      const calls = async () =>
        (
          await worker.evaluate(() => (globalThis as unknown as Recorder).calls)
        ).map((url) => ({
          name: new URL(url).pathname.replace("/api/trpc/", ""),
          url,
        }));
      const sync = async () => {
        const count = async () =>
          (await calls()).filter((c) => c.name === "links.fingerprints").length;
        const before = await count();
        await worker.evaluate(() =>
          chrome.alarms.create("sync", {
            when: Date.now(),
            periodInMinutes: 15,
          }),
        );
        await expect.poll(count).toBeGreaterThan(before);
      };
      const pages = () =>
        worker.evaluate(
          async () => (await chrome.storage.local.get("pages")).pages ?? [],
        );
      const article = context.pages()[0] ?? (await context.newPage());
      // A repeated quote requires the clipper to restore the saved DOM range.
      await article.route(isArticle, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<!doctype html><title>Research article</title><main style="padding:80px"><p>${quote}</p><p>${quote}</p></main>`,
        }),
      );
      await article.goto(url);
      // Read the closed shadow root through Chromium's accessibility tree.
      const cdp = await context.newCDPSession(article);
      const labels = async () => {
        const { nodes } = await cdp.send("Accessibility.getFullAXTree");
        return nodes.map((node) => String(node.name?.value ?? ""));
      };
      const box = async (label: string) => {
        const { nodes } = await cdp.send("Accessibility.getFullAXTree");
        const node = nodes.find(
          (n) =>
            n.role?.value === "button" &&
            String(n.name?.value ?? "").includes(label),
        );
        if (!node?.backendDOMNodeId) return;
        const { model } = await cdp.send("DOM.getBoxModel", {
          backendNodeId: node.backendDOMNodeId,
        });
        const [x = 0, y = 0] = model.border;
        return { x, y, width: model.width, height: model.height };
      };
      const press = async (label: string) => {
        await expect.poll(() => box(label)).toBeTruthy();
        const at = (await box(label))!;
        await article.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
      };
      await provide({
        article,
        worker,
        calls,
        sync,
        pages,
        box,
        press,
        popupURL,
        labels,
      });
    } finally {
      await context.close();
    }
  },
});

async function startHighlight({ article, labels }: Clipper, note: string) {
  await article.bringToFront();
  await article.locator("p").first().selectText();
  await article.keyboard.press("Shift");
  await expect.poll(labels).toContain("Highlight");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Only you");
  await article.keyboard.insertText(note);
}

test("the popup saves a page and the clipper restores its original highlight", async ({
  clipper,
  db,
}) => {
  const { article, popupURL, labels } = clipper;
  const context = article.context();
  // The popup queries the active tab, so open its UI in the background.
  const popup = await context.newPage();
  await article.bringToFront();
  await popup.goto(popupURL);
  await expect(popup).toHaveTitle("Save to HighlightClub");
  await expect(popup.getByText("HighlightClub", { exact: true })).toBeVisible();
  await expect(popup.getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    process.env.NEXTAUTH_URL + "/privacy",
  );
  await expect(popup.getByRole("link", { name: "Help" })).toHaveAttribute(
    "href",
    process.env.NEXTAUTH_URL + "/support",
  );
  const status = popup.getByRole("status");
  await expect(status).toHaveText("Sign in to save pages and highlights.");
  const { id: ownerId } = await signIn(context, db);
  await db.collection.create({
    data: { name: "Book club", visibility: "SHARED", ownerId },
  });
  await popup.reload();
  await expect(popup.getByText("Only you")).toBeVisible();
  const collection = popup.getByRole("combobox", { name: "Collection" });
  await collection.selectOption({ label: "Book club · Shared" });
  await expect(popup.getByText("Shared with Book club")).toBeVisible();
  await collection.selectOption("");
  await expect(popup.getByText("Only you")).toBeVisible();
  await popup.getByRole("button", { name: "Save link" }).click();
  await expect(status).toHaveText("Saved to Library");
  // The open tab learns about the page without another sync or visit.
  await expect.poll(labels).toContain("0 comments. " + MARKER);
  await article.bringToFront();
  await popup.reload();
  await expect(status).toHaveText("Already in your library");

  const note = "Read again next week";
  await startHighlight(clipper, note);
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Highlight saved");
  await article.reload();
  await expect
    .poll(async () => {
      await article.mouse.move(5, 5);
      await article
        .locator("p")
        .first()
        .hover({ position: { x: 30, y: 7 } });
      return labels();
    })
    .toContain(note);

  const opened = context.waitForEvent("page");
  await popup.getByRole("link", { name: /View in HighlightClub/ }).click();
  const saved = await opened;
  await expect(
    saved.getByRole("heading", { name: "Research article" }),
  ).toBeVisible();
  await expect(saved.locator("blockquote mark")).toHaveText(quote);
  await expect(saved.getByText(note)).toBeVisible();
});

test("a reply on the original page reaches an invited reader in the web app", async ({
  clipper,
  db,
  guest,
}) => {
  const { article, labels } = clipper;
  const { id: ownerId } = await signIn(article.context(), db);
  const question = "What stood out?";
  await startHighlight(clipper, question);
  await article.keyboard.press("Tab"); // collection picker
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Highlight saved");
  const link = await db.link.findFirstOrThrow({
    where: { url, ownerId },
    select: { id: true },
  });
  await db.linkInvitation.create({
    data: {
      linkId: link.id,
      inviteeEmail: guest.email,
      role: "COMMENT",
      acceptedAt: new Date(),
    },
  });
  const subscribed = await liveUpdates(guest.page.context());
  await guest.page.goto("/dashboard/" + link.id);
  await subscribed("private-user-" + guest.id);
  await expect(guest.page.getByText(question)).toBeVisible();
  await article.bringToFront();
  await article
    .locator("p")
    .first()
    .click({ position: { x: 30, y: 7 } });
  await expect.poll(labels).toContain("Reply to this highlight");
  // The panel starts on Open discussion, then the author, Reply and editor.
  await article.keyboard.press("Tab");
  await article.keyboard.press("Tab");
  await article.keyboard.press("Tab");
  const reply = "The first sentence is worth revisiting.";
  await article.keyboard.insertText(reply);
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Reply sent");
  await expect(
    guest.page.locator(".passage .reply").getByText(reply),
  ).toBeVisible();
});

test("a concurrent shared save cannot publish a private highlight draft", async ({
  clipper,
  db,
  baseURL,
}) => {
  const { article, labels } = clipper;
  const { id: ownerId } = await signIn(article.context(), db);
  const shared = await db.collection.create({
    data: { name: "Book club", visibility: "SHARED", ownerId },
  });
  await startHighlight(clipper, "Keep this private");

  const web = await article.context().newPage();
  await web.goto(new URL("/dashboard/add", baseURL).href);
  await web.getByLabel("URL").fill(url);
  await web.getByLabel("Collection").selectOption(shared.id);
  await web.getByRole("button", { name: "Save link" }).click();
  await expect(web.getByRole("heading", { name: "Link saved" })).toBeVisible();

  await article.bringToFront();
  await article.keyboard.press("Tab"); // collection picker for a new page
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect
    .poll(labels)
    .toContain(
      "This link changed. Reopen HighlightClub to check who can see it.",
    );
  expect(await db.comment.count({ where: { authorId: ownerId } })).toBe(0);
});

// An article saved by another reader and shared with this one.
async function share(
  db: PrismaClient,
  reader: { id: string; email: string },
  notes: string[],
  address = url,
) {
  const owner = await db.user.create({
    data: { name: "Carol", email: crypto.randomUUID() + "@example.test" },
  });
  const link = await db.link.create({
    data: { url: address, ownerId: owner.id },
  });
  const grant = await db.linkInvitation.create({
    data: {
      linkId: link.id,
      inviteeEmail: reader.email,
      role: "COMMENT",
      acceptedAt: new Date(),
    },
  });
  const add = async (text: string, parentId?: string) => {
    const comment = await db.comment.create({
      data: {
        text,
        parentId,
        quote: parentId ? null : quote,
        linkId: link.id,
        authorId: owner.id,
      },
    });
    const notice = await db.notification.create({
      data: {
        userId: reader.id,
        entityId: comment.id,
        type: parentId ? "COMMENT_REPLY" : "NEW_COMMENT",
      },
    });
    return { id: comment.id, notice: notice.id };
  };
  const comments = [];
  for (const note of notes) comments.push(await add(note));
  return { link, grant, comments, add };
}
const isRead = async (db: PrismaClient, id: string) =>
  (await db.notification.findUniqueOrThrow({ where: { id } })).isRead;

test("a reader who arrives from elsewhere finds and reads the discussions", async ({
  clipper,
  db,
}) => {
  test.setTimeout(75_000);
  const { article, labels, sync, calls } = clipper;
  const reader = await signIn(article.context(), db);
  const { comments, add } = await share(db, reader, ["First", "Second"]);
  const [first, second] = comments;
  if (!first || !second) throw Error("Missing comments");
  await sync();
  await article.goto(url + "?utm_source=search&gclid=1#section");
  await expect.poll(labels).toContain("2 comments, 2 unread. " + MARKER);
  const lookup = (await calls())
    .filter((c) => c.name === "links.forPage")
    .at(-1);
  expect(lookup?.url).not.toMatch(/utm_source|gclid|section/);

  // The article has no controls, so the marker is the first stop.
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Discussions on this page");
  await expect.poll(async () => (await labels()).join()).toContain("Carol");
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Reply to this highlight");
  await expect.poll(() => isRead(db, first.notice)).toBe(true);
  expect(await isRead(db, second.notice)).toBe(false);
  await expect.poll(labels).toContain("2 comments, 1 unread. " + MARKER);

  // Jumping to a section keeps the discussion open.
  await article.evaluate(() => (location.hash = "another"));
  await db.notification.update({
    where: { id: first.notice },
    data: { isRead: false },
  });
  const reply = await add("A later reply", first.id);
  await expect
    .poll(() => isRead(db, reply.notice), { timeout: 20_000 })
    .toBe(true);
  // Polling clears what is new on screen, not what the reader marked unread.
  expect(await isRead(db, first.notice)).toBe(false);

  // Escape returns the focus to the marker.
  await article.keyboard.press("Escape");
  await expect.poll(labels).not.toContain("Reply to this highlight");
  await article.keyboard.press("Enter");
  await expect.poll(labels).toContain("Discussions on this page");
});

test("unrelated pages never reach the app, also inside a single-page app", async ({
  clipper,
  db,
}) => {
  const { article, labels, sync, pages, calls, worker } = clipper;
  const reader = await signIn(article.context(), db);
  await share(db, reader, ["Hello"]);
  await sync();
  // Until the list is stored, a lookup would wait and go unnoticed.
  await expect.poll(pages).toHaveLength(1);
  const sent: string[] = [];
  article.on("request", (request) => sent.push(request.url()));
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder & { asked: string[] };
    scope.calls = [];
    scope.asked = [];
    (
      chrome as unknown as {
        runtime: {
          onMessage: { addListener: (f: (m: { url: string }) => void) => void };
        };
      }
    ).runtime.onMessage.addListener(({ url }) => void scope.asked.push(url));
  });
  const asked = () =>
    worker.evaluate(() => (globalThis as unknown as { asked: string[] }).asked);
  const unrelated = "http://127.0.0.1/unrelated?id=7";
  await article.goto(unrelated);
  await article.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect.poll(asked).toEqual([unrelated, unrelated]);
  // The worker has the address. Give a request time to show up.
  await article.waitForTimeout(700);
  expect(await calls()).toEqual([]);
  expect(sent.filter((to) => to.startsWith(process.env.NEXTAUTH_URL!))).toEqual(
    [],
  );

  await article.evaluate(() => history.pushState(null, "", "/article"));
  await expect.poll(labels).toContain("1 comment, 1 unread. " + MARKER);
  expect((await calls()).map((c) => c.name)).toEqual(["links.forPage"]);
  await article.evaluate(() => history.pushState(null, "", "/article?id=2"));
  await expect.poll(async () => (await labels()).join()).not.toContain(MARKER);
  await article.goBack();
  await expect.poll(labels).toContain("1 comment, 1 unread. " + MARKER);
});

test("the 15-minute sync updates an open page after sharing and revoking", async ({
  clipper,
  db,
}) => {
  const { article, labels, sync, pages, press, worker } = clipper;
  const text = async () => (await labels()).join();
  const alarm = await worker.evaluate(() => chrome.alarms.get("sync"));
  expect(alarm?.periodInMinutes).toBe(15);
  const reader = await signIn(article.context(), db);
  await sync();
  expect(await pages()).toEqual([]);
  const { grant } = await share(db, reader, ["From Carol"]);
  await sync();
  await expect.poll(text).toContain("1 comment, 1 unread. " + MARKER);
  await db.linkInvitation.delete({ where: { id: grant.id } });
  await sync();
  await expect.poll(pages).toEqual([]);
  await expect.poll(text).not.toContain(MARKER);

  // The reader's own copy keeps the page on the list, but not Carol's notes.
  await db.link.create({ data: { url, ownerId: reader.id } });
  const again = await share(db, reader, ["Shared again"]);
  await sync();
  await expect.poll(text).toContain("1 comment, 1 unread. " + MARKER);
  await press(MARKER);
  await expect.poll(text).toContain("Shared by Carol");
  await db.linkInvitation.delete({ where: { id: again.grant.id } });
  await sync();
  await expect.poll(text).toContain("0 comments. " + MARKER);
  await expect.poll(text).toContain("No discussions yet");
  expect(await text()).not.toContain("Shared by Carol");
});

test("signing out or switching accounts ends the previous reader's work", async ({
  clipper,
  db,
}) => {
  const { article, labels, sync, pages, press, worker, calls } = clipper;
  const context = article.context();
  const text = async () => (await labels()).join();
  const openApp = async () => {
    const app = await context.newPage();
    await app.goto(process.env.NEXTAUTH_URL!);
    await app.close();
    await article.bringToFront();
  };
  const alice = await signIn(context, db);
  const { link, comments } = await share(db, alice, ["Topic"]);
  const startReply = async () => {
    await press(MARKER);
    await expect.poll(text).toContain("Carol");
    await article.keyboard.press("Tab");
    await article.keyboard.press("Enter");
    await expect.poll(labels).toContain("Reply to this highlight");
    for (let i = 0; i < 3; i++) await article.keyboard.press("Tab");
    await article.keyboard.insertText("Written by the previous reader");
  };
  await sync();
  await expect.poll(text).toContain(MARKER);
  await startReply();

  // Bob can comment here too, so only the binding stops Alice's reply.
  await worker.evaluate(() => {
    (globalThis as unknown as Recorder).held = "comment.getByLinkId";
  });
  const before = (await calls()).length;
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect
    .poll(async () =>
      (await calls()).slice(before).some((c) => c.name.startsWith("comment.")),
    )
    .toBe(true);
  const bob = await signIn(context, db, "Bob");
  await db.linkInvitation.create({
    data: {
      linkId: link.id,
      inviteeEmail: bob.email,
      role: "COMMENT",
      acceptedAt: new Date(),
    },
  });
  await openApp();
  await expect.poll(text).toContain("Your HighlightClub account changed.");
  expect(await text()).not.toContain("Reply to this highlight");
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder;
    scope.held = undefined;
    scope.release?.();
  });
  await expect.poll(text).toContain("1 comment. " + MARKER);

  // Carol signs in without any app page loading. The server refuses the reply.
  await startReply();
  const dana = await signIn(context, db, "Dana");
  await db.linkInvitation.create({
    data: {
      linkId: link.id,
      inviteeEmail: dana.email,
      role: "COMMENT",
      acceptedAt: new Date(),
    },
  });
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect.poll(text).not.toContain("Reply to this highlight");
  expect(
    await db.comment.findMany({
      where: { linkId: link.id },
      select: { id: true },
    }),
  ).toEqual([{ id: comments[0]?.id }]);

  expect(await pages()).toHaveLength(1);
  await context.clearCookies();
  await openApp();
  await expect.poll(pages).toEqual([]);
  await expect.poll(text).not.toContain(MARKER);
});

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;

test("the marker moves by keyboard and drag, and steps aside for controls", async ({
  clipper,
  db,
}) => {
  test.setTimeout(60_000);
  const { article, box, sync } = clipper;
  const reader = await signIn(article.context(), db);
  await share(db, reader, ["Hello"]);
  await sync();
  await expect.poll(() => box(MARKER)).toBeTruthy();
  // Measure once the extension's font has replaced the fallback.
  const at = async () => {
    await article.evaluate(() => document.fonts.ready);
    return (await box(MARKER))!;
  };
  const home = await at();
  for (const kind of ["edge", "shadow", "iframe", "script"] as const) {
    const obstacle = await article.evaluate(
      ({ kind, home }) => {
        const el = document.createElement(kind === "iframe" ? "iframe" : "div");
        el.id = "obstacle";
        // A few pixels wide or only touching the edge: easy to miss by sampling.
        const spot =
          kind === "edge"
            ? [home.x - 40, home.y - 30, 60, 34]
            : kind === "shadow"
              ? [home.x + home.width / 4 - 3, home.y + 4, 6, 12]
              : [home.x - 20, home.y - 10, home.width + 20, home.height + 20];
        const [x, y, width, height] = spot;
        const style = `position:fixed;padding:0;border:0;left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
        if (kind === "iframe") {
          el.tabIndex = -1;
          el.style.cssText = style;
        } else if (kind === "script")
          el.style.cssText = style + ";cursor:pointer";
        else
          (kind === "shadow"
            ? el.attachShadow({ mode: "open" })
            : el
          ).innerHTML = `<button style="${style}"></button>`;
        document.body.append(el);
        return { x: x!, y: y!, width: width!, height: height! };
      },
      { kind, home },
    );
    expect(overlap(home, obstacle), kind).toBe(true);
    await expect
      .poll(async () => overlap(await at(), obstacle), { message: kind })
      .toBe(false);
    await article.evaluate(() => document.querySelector("#obstacle")?.remove());
    // Start each case from the same place.
    await article.reload();
    await expect.poll(at).toEqual(home);
  }

  await article.keyboard.press("Tab");
  await article.keyboard.press("ArrowUp");
  await expect.poll(async () => (await at()).y).toBeLessThan(home.y);
  await article.keyboard.press("ArrowLeft");
  await expect.poll(async () => (await at()).x).toBeLessThan(20);
  const moved = await at();
  await article.reload();
  await expect.poll(at).toEqual(moved);

  await article.mouse.move(moved.x + 10, moved.y + 10);
  await article.mouse.down();
  await article.mouse.move(900, 500, { steps: 4 });
  await article.mouse.up();
  await expect.poll(async () => (await at()).x).toBe(home.x);
  // Dropping it doesn't open the discussions.
  expect(await clipper.labels()).not.toContain("Discussions on this page");
});

test("the marker can be hidden on one site or everywhere", async ({
  clipper,
  db,
}) => {
  test.setTimeout(60_000);
  const { article, labels, sync, press, popupURL } = clipper;
  const reader = await signIn(article.context(), db);
  const sites = ["http://127.0.0.1/", "http://other.test/"] as const;
  for (const site of sites) await share(db, reader, ["Hello"], site);
  await sync();
  const visible = async (site: string) => {
    await article.goto(site);
    // Marks stay, so hovering the passage shows that the lookup is done.
    await expect
      .poll(() =>
        article.evaluate(
          () => CSS.highlights.get("knotion-passages")?.size ?? 0,
        ),
      )
      .toBe(1);
    return (await labels()).join().includes(MARKER);
  };
  const [one, two] = sites;
  // The quote must be unambiguous to be marked without a saved range.
  await article.unroute(isArticle);
  await article.route(isArticle, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Article</title><p>" + quote,
    }),
  );
  expect(await visible(two)).toBe(true);
  expect(await visible(one)).toBe(true);
  await press(MARKER);
  await press("Hide on this site");
  await expect.poll(async () => (await labels()).join()).not.toContain(MARKER);
  expect(await visible(one)).toBe(false);
  expect(await visible(two)).toBe(true);

  await article.goto(one);
  const popup = await article.context().newPage();
  // The popup asks for the active tab.
  await article.bringToFront();
  await popup.goto(popupURL);
  const here = popup.getByLabel("Show on 127.0.0.1");
  await expect(here).not.toBeChecked();
  await here.check();
  await expect.poll(async () => (await labels()).join()).toContain(MARKER);

  expect(await visible(two)).toBe(true);
  await press(MARKER);
  await press("Hide on all sites");
  await expect.poll(async () => (await labels()).join()).not.toContain(MARKER);
  expect(await visible(two)).toBe(false);
  expect(await visible(one)).toBe(false);
  await article.bringToFront();
  await popup.reload();
  await popup.getByLabel("Show on all sites").check();
  await expect.poll(async () => (await labels()).join()).toContain(MARKER);
  expect(await visible(one)).toBe(true);
});

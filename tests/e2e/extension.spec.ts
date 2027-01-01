import { chromium, type Page, type Worker } from "@playwright/test";
import type { PrismaClient } from "@prisma/client";
import { execFileSync } from "node:child_process";
import { cpSync } from "node:fs";
import { basename } from "node:path";
import { fingerprint } from "../../src/lib/page";
import { test as base, expect, isolate, liveUpdates, signIn } from "./fixtures";

const url = "http://127.0.0.1/article";
const quote = "A page worth remembering.";
type Box = { x: number; y: number; width: number; height: number };
// What the clipper shows on one page, and a way to click it.
type View = {
  box: (label: string) => Promise<Box | undefined>;
  press: (label: string) => Promise<void>;
  labels: () => Promise<string[]>;
  text: () => Promise<string>;
};
type Clipper = View & {
  view: (page: Page) => Promise<View>;
  article: Page;
  worker: Worker;
  // Requests the extension's worker sent to the app, by procedure.
  calls: () => Promise<{ name: string; url: string }[]>;
  // Fire the worker's own alarm, as Chrome does every 15 minutes.
  sync: () => Promise<void>;
  pages: () => Promise<string[]>;
  popupURL: string;
};

type Recorder = {
  fetch: typeof fetch;
  calls: string[];
  held?: string;
  delayed?: string;
  // Answers that get lost on the way back.
  lost?: string;
  release?: () => void;
  // Opens a storage read that a test holds back.
  read?: () => void;
  // Every page list the worker stored.
  lists?: string[][];
};
declare const chrome: {
  alarms: {
    create: (
      name: string,
      info: { when: number; periodInMinutes: number },
    ) => Promise<void>;
    get: (name: string) => Promise<{ periodInMinutes?: number } | undefined>;
  };
  storage: {
    local: {
      get: (key: string) => Promise<{ pages?: string[] }>;
      onChanged: {
        addListener: (
          listener: (changes: { pages?: { newValue: string[] } }) => void,
        ) => void;
      };
    };
  };
};
// Two sites with the same text. Only some of their pages are saved.
const isArticle = (address: URL) =>
  ["127.0.0.1", "other.test"].includes(address.hostname) && !address.port;
const MARKER = "Open discussions on this page";
const CHANGED = "Who can read this changed.";
const invite = (db: PrismaClient, linkId: string, inviteeEmail: string) =>
  db.linkInvitation.create({
    data: { linkId, inviteeEmail, role: "COMMENT", acceptedAt: new Date() },
  });

async function view(page: Page): Promise<View> {
  // Read the closed shadow root through Chromium's accessibility tree.
  const cdp = await page.context().newCDPSession(page);
  const labels = async () => {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    return nodes.map((node) => String(node.name?.value ?? ""));
  };
  const box = async (label: string) => {
    const { nodes } = await cdp.send("Accessibility.getFullAXTree");
    const node = nodes.find(
      (n) =>
        ["button", "checkbox", "radio", "textbox"].includes(
          String(n.role?.value),
        ) && String(n.name?.value ?? "").includes(label),
    );
    if (!node?.backendDOMNodeId) return;
    await cdp.send("DOM.scrollIntoViewIfNeeded", {
      backendNodeId: node.backendDOMNodeId,
    });
    const { model } = await cdp.send("DOM.getBoxModel", {
      backendNodeId: node.backendDOMNodeId,
    });
    const [x = 0, y = 0] = model.border;
    return { x, y, width: model.width, height: model.height };
  };
  const press = async (label: string) => {
    await expect.poll(() => box(label)).toBeTruthy();
    const at = (await box(label))!;
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  };
  return { box, press, labels, text: async () => (await labels()).join() };
}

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
      // Record the worker's requests, and let a test hold back a request or its answer.
      await worker.evaluate(() => {
        const scope = globalThis as unknown as Recorder;
        const send = scope.fetch;
        scope.calls = [];
        scope.fetch = async (...args) => {
          const url = new Request(...args).url;
          scope.calls.push(url);
          const wait = async (pattern?: string) => {
            if (pattern && new RegExp(pattern).test(url))
              await new Promise<void>((resolve) => (scope.release = resolve));
          };
          await wait(scope.delayed);
          const response = await send(...args);
          if (scope.lost && url.includes(scope.lost)) throw Error("Lost");
          await wait(scope.held);
          return response;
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
      await provide({
        article,
        worker,
        calls,
        sync,
        pages,
        popupURL,
        view,
        ...(await view(article)),
      });
    } finally {
      await context.close();
    }
  },
});

// The popup asks for the active tab, so open its UI in the background.
async function openPopup({ popupURL }: Clipper, page: Page) {
  const popup = await page.context().newPage();
  await page.bringToFront();
  await popup.goto(popupURL);
  return popup;
}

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
  const { article, labels } = clipper;
  const context = article.context();
  const popup = await openPopup(clipper, article);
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
  await invite(db, link.id, guest.email);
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
  const { article, press, text } = clipper;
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
  const count = () => db.comment.count({ where: { authorId: ownerId } });
  await expect.poll(text).toContain(CHANGED);
  await expect.poll(text).toContain("Shared with Book club");
  expect(await text()).toContain("Keep this private");
  const refuse = async () => {
    await press("Save highlight");
    await article.waitForTimeout(500);
    expect(await count()).toBe(0);
  };
  await refuse();

  // Agreeing to one audience doesn't cover the next one.
  await press(CHANGED);
  const link = await db.link.findFirstOrThrow({ where: { url, ownerId } });
  await invite(db, link.id, "someone@example.test");
  await refuse();
  await expect.poll(text).toContain("Visible to everyone invited");
  await refuse();
  await press(CHANGED);
  await press("Save highlight");
  await expect.poll(text).toContain("Highlight saved");
  expect(await count()).toBe(1);
});

async function discuss(clipper: Clipper, page: Page) {
  const popup = await openPopup(clipper, page);
  const closed = popup.waitForEvent("close");
  await popup.getByRole("button", { name: "Discuss this page" }).click();
  await closed;
}

test("a reader discusses an unsaved page and invites a friend to it", async ({
  clipper,
  db,
  guest,
}) => {
  test.setTimeout(90_000);
  const { article, press, text, worker } = clipper;
  const { id: ownerId } = await signIn(article.context(), db);
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  expect(await text()).toContain("they can read and comment on everything");
  const question = "Is this worth reading?";
  await article.keyboard.insertText(question);
  await article.keyboard.press("Tab"); // collection picker
  await article.keyboard.press("Tab");
  await article.keyboard.insertText(guest.email);
  await press("Send comment");
  await expect.poll(text).toContain(`Comment sent and ${guest.email} invited`);
  const link = await db.link.findFirstOrThrow({
    where: { ownerId },
    include: { comments: true, collections: true, invitations: true },
  });
  const [root] = link.comments;
  expect(link).toMatchObject({
    url,
    collections: [],
    comments: [{ text: question, quote: null, rangeSelector: null }],
    invitations: [
      {
        inviteeEmail: guest.email,
        role: "COMMENT",
        focusId: root?.id,
        acceptedAt: null,
      },
    ],
  });

  await guest.page.goto("/inbox");
  await guest.page.getByRole("button", { name: "Accept" }).click();
  await expect(guest.page.getByText(question, { exact: true })).toBeVisible();

  // The reader carries on from the marker, without leaving the article.
  await press(MARKER);
  await press(question);
  await expect.poll(text).toContain("Reply to this page note");
  await expect.poll(text).toContain("Visible to everyone invited");
  // Open discussion, then the author, Reply and the editor.
  for (let i = 0; i < 3; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("I think so");
  await press("Send reply");
  await expect.poll(text).toContain("Reply sent");
  const received = (type: string) =>
    db.notification.findMany({
      where: { userId: guest.id, type, isRead: false },
      select: { entityId: true },
    });
  const reply = await db.comment.findFirstOrThrow({
    where: { text: "I think so", linkId: link.id },
  });
  expect(reply.parentId).toBe(root?.id);
  expect(await received("COMMENT_REPLY")).toEqual([{ entityId: reply.id }]);

  // A second topic for the same readers. An invitation that is refused, or
  // whose answer is lost, never sends the comment again.
  const another = async (comment: string, email: string) => {
    await press(MARKER);
    await press("Discuss this page");
    await expect.poll(text).toContain("Visible to everyone invited");
    await article.keyboard.insertText(comment);
    await article.keyboard.press("Tab");
    await article.keyboard.insertText(email);
    await press("Send comment");
    await expect.poll(text).not.toContain(email);
    await expect
      .poll(text)
      .toContain("Comment sent. Check in HighlightClub who is invited.");
    const sent = await db.comment.findMany({
      where: { linkId: link.id, text: comment },
    });
    expect(sent).toHaveLength(1);
    return sent[0]?.id;
  };
  const second = await another("How does this apply to us?", guest.email);
  expect(await received("NEW_COMMENT")).toEqual([{ entityId: second }]);
  await worker.evaluate(() => {
    (globalThis as unknown as Recorder).lost = "sharing.invite";
  });
  await another("One more thing", "late@example.test");
  expect(
    await db.linkInvitation.count({
      where: { linkId: link.id, inviteeEmail: "late@example.test" },
    }),
  ).toBe(1);

  // A tab that was open before the extension can't show the panel.
  const popup = await openPopup(clipper, article);
  await popup.evaluate(() => {
    (
      chrome as unknown as { tabs: { sendMessage: () => Promise<void> } }
    ).tabs.sendMessage = () => Promise.reject(Error("No receiver"));
  });
  await popup.getByRole("button", { name: "Discuss this page" }).click();
  await expect(popup.getByRole("status")).toHaveText(
    "Refresh this page, then try again.",
  );
});

test("a passage can be attached to a page comment and removed again", async ({
  clipper,
  db,
}) => {
  const { article, press, text } = clipper;
  const { id: authorId } = await signIn(article.context(), db);
  // Three clicks select the paragraph.
  const attach = async () => {
    await article.locator("p").first().click({ clickCount: 3 });
    await expect.poll(text).toContain("Remove passage");
  };
  const sent = (comment: string) =>
    db.comment.findFirstOrThrow({ where: { authorId, text: comment } });
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("About the page");
  await attach();
  await press("Remove passage");
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  expect(await sent("About the page")).toMatchObject({
    quote: null,
    rangeStart: null,
    rangeSelector: null,
  });

  // An address or a passage alone is already a draft to keep.
  await press(MARKER);
  await press("Discuss this page");
  await expect.poll(text).toContain("Only you");
  await article.keyboard.press("Tab");
  await article.keyboard.insertText("friend@example.test");
  await press(MARKER);
  await expect.poll(text).toContain("Send your draft or close it first.");
  expect(await text()).toContain("friend@example.test");
  await article.keyboard.press("Escape");
  await expect.poll(text, { timeout: 10_000 }).not.toContain("Send your draft");
  await press(MARKER);
  await press("Discuss this page");
  await expect.poll(text).toContain("Only you");
  await attach();
  await press(MARKER);
  await expect.poll(text).toContain("Send your draft or close it first.");
  await discuss(clipper, article);
  await article.waitForTimeout(500);
  expect(await text()).toContain("Remove passage");
  await press("Remove passage"); // returns to the comment
  await article.keyboard.insertText("About a passage");
  await attach();
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  const passage = await sent("About a passage");
  expect(passage.quote).toBe(quote);
  expect(passage.rangeSelector).toBeTruthy();

  // Now the toolbar opens the list, with both kinds.
  await discuss(clipper, article);
  await expect.poll(text).toContain("Discussions on this page");
  await expect.poll(text).toContain("Page note by Alice");
  await press("About the page");
  await expect.poll(text).toContain("Reply to this page note");
  await article.keyboard.press("Escape");
  await press(MARKER);
  await press(quote);
  await expect.poll(text).toContain("Reply to this highlight");
});

test("view-only readers can't reply, and a lost permission keeps the draft", async ({
  clipper,
  db,
}) => {
  const { article, press, text, box, sync } = clipper;
  const reader = await signIn(article.context(), db);
  const viewing = await share(db, reader, []);
  await viewing.add("Read only", undefined, null);
  const role = (id: string, role: string) =>
    db.linkInvitation.update({ where: { id }, data: { role } });
  await role(viewing.grant.id, "VIEW");
  await sync();
  await press(MARKER);
  await press("Read only");
  await expect.poll(text).toContain("You have view-only access.");
  expect(await box("Send reply")).toBeUndefined();
  expect(await box("Reply to Carol")).toBeUndefined();

  const open = await share(db, reader, []);
  await article.keyboard.press("Escape");
  await press(MARKER);
  await press("Discuss this page");
  await expect.poll(text).toContain("Shared by Carol · View only");
  expect(await text()).toContain("Invite someone by email");
  await article.keyboard.insertText("For Carol");
  // An unfinished address, past the destination and the collection.
  for (let i = 0; i < 3; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("unfinished");
  await expect.poll(text).toContain("unfinished");
  // The newest copy comes first.
  await press("Shared by Carol");
  await expect.poll(text).toContain("Visible to everyone invited");
  expect(await text()).not.toContain("Invite someone by email");

  await role(open.grant.id, "VIEW");
  await press("Send comment");
  await expect.poll(text).toContain("You can’t comment on that reader’s copy");
  await expect.poll(text).toContain("Only you");
  const mine = () =>
    db.comment.findMany({
      where: { authorId: reader.id },
      select: { text: true, link: { select: { ownerId: true } } },
    });
  // The address is back with its field. Without it only the consent is missing.
  expect(await text()).toContain("unfinished");
  await press("Invite someone by email");
  await article.keyboard.press("ControlOrMeta+a");
  await article.keyboard.press("Backspace");
  await expect.poll(text).not.toContain("unfinished");
  await press("Send comment");
  await article.waitForTimeout(500);
  expect(await mine()).toEqual([]);
  await press(CHANGED);
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  expect(await mine()).toEqual([
    { text: "For Carol", link: { ownerId: reader.id } },
  ]);
});

test("the same unsaved page discussed in two tabs is saved once, privately", async ({
  clipper,
  db,
}) => {
  const { article, press, text, view } = clipper;
  const context = article.context();
  const { id: ownerId } = await signIn(context, db);
  const tab = await context.newPage();
  await tab.route(isArticle, (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Article</title>" }),
  );
  await tab.goto(url + "?utm_source=mail#section");
  const other = await view(tab);
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("First tab");
  await discuss(clipper, tab);
  await expect.poll(other.text).toContain("Only you");
  await tab.keyboard.insertText("Second tab");
  await other.press("Send comment");
  await expect.poll(other.text).toContain("Comment sent");
  await article.bringToFront();
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  const links = await db.link.findMany({
    where: { ownerId },
    select: {
      collections: true,
      invitations: true,
      comments: { select: { text: true }, orderBy: { createdAt: "asc" } },
    },
  });
  expect(links).toEqual([
    {
      collections: [],
      invitations: [],
      comments: [{ text: "Second tab" }, { text: "First tab" }],
    },
  ]);
});

test("a late answer shows nothing after the page or the reader changed", async ({
  clipper,
  db,
}) => {
  const { article, press, text, worker, calls } = clipper;
  const context = article.context();
  const alice = await signIn(context, db);
  const hold = (held?: string) =>
    worker.evaluate((held) => {
      const scope = globalThis as unknown as Recorder;
      scope.held = held;
      const resume = scope.release;
      scope.release = undefined;
      resume?.();
    }, held);
  const waiting = () =>
    expect
      .poll(() =>
        worker.evaluate(() => !!(globalThis as unknown as Recorder).release),
      )
      .toBe(true);

  // A refusal arrives once a single-page app shows an unrelated page.
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("About the article");
  const link = await db.link.create({ data: { url, ownerId: alice.id } });
  await invite(db, link.id, "someone@example.test");
  await hold("comment.create");
  await press("Send comment");
  await waiting();
  await article.evaluate(() => history.pushState(null, "", "/unrelated"));
  await expect.poll(text).not.toContain("About the article");
  await hold();
  await article.waitForTimeout(700);
  expect((await calls()).map((c) => c.url).join()).not.toContain("unrelated");

  // Someone else signs in while the invitation is on its way.
  await article.goBack();
  await discuss(clipper, article);
  await expect.poll(text).toContain("Visible to everyone invited");
  await article.keyboard.insertText("From Alice");
  await article.keyboard.press("Tab");
  await article.keyboard.insertText("friend@example.test");
  await hold("sharing.invite");
  await press("Send comment");
  await waiting();
  const openAs = async (name: string) => {
    const reader = await signIn(context, db, name);
    const app = await context.newPage();
    await app.goto(process.env.NEXTAUTH_URL!);
    await app.close();
    await article.bringToFront();
    return reader;
  };
  await openAs("Bob");
  await expect.poll(text).toContain("Your HighlightClub account changed.");
  await hold();
  await article.waitForTimeout(700);
  expect(await text()).not.toContain("Comment sent");

  // Bob's own message, with the address he invited, goes with him.
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("From Bob");
  await press("Invite someone by email");
  await article.keyboard.insertText("bobs-friend@example.test");
  await press("Send comment");
  await expect.poll(text).toContain("bobs-friend@example.test invited");
  await openAs("Dana");
  await expect
    .poll(text, { timeout: 1500 })
    .not.toContain("bobs-friend@example.test");
});

test("a draft for a collection doesn't move a copy saved in the meantime", async ({
  clipper,
  db,
}) => {
  const { article, press, text } = clipper;
  const { id: ownerId } = await signIn(article.context(), db);
  await db.collection.create({
    data: { name: "Book club", visibility: "SHARED", ownerId },
  });
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("For the book club");
  await article.keyboard.press("Tab");
  await article.keyboard.press("b"); // the picker jumps to Book club
  await expect.poll(text).toContain("Shared with Book club");
  await db.link.create({ data: { url: url + "#elsewhere", ownerId } });
  await press("Send comment");
  await expect.poll(text).toContain(CHANGED);
  await expect.poll(text).toContain("Only you");
  expect(await db.comment.count({ where: { authorId: ownerId } })).toBe(0);
  await press(CHANGED);
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  const links = await db.link.findMany({
    where: { ownerId },
    select: { collections: true, comments: { select: { text: true } } },
  });
  expect(links).toEqual([
    { collections: [], comments: [{ text: "For the book club" }] },
  ]);
});

test("a collection shared during a draft gets neither the page nor the comment", async ({
  clipper,
  db,
}) => {
  const { article, press, text } = clipper;
  const { id: ownerId } = await signIn(article.context(), db);
  const collection = await db.collection.create({
    data: { name: "Book club", ownerId },
  });
  await discuss(clipper, article);
  await expect.poll(text).toContain("Only you");
  await article.keyboard.insertText("Keep this private");
  await article.keyboard.press("Tab");
  await article.keyboard.press("b"); // the picker jumps to Book club
  const change = (data: { name?: string; visibility?: string }) =>
    db.collection.update({ where: { id: collection.id }, data });
  await change({ visibility: "SHARED" });
  await press("Send comment");
  await expect.poll(text).toContain("Shared with Book club");
  expect(await text()).toContain(CHANGED);
  expect(await db.link.count({ where: { ownerId } })).toBe(0);
  await press(CHANGED);
  await change({ name: "Film club" });
  await press("Send comment");
  await expect.poll(text).toContain("Shared with Film club");
  await press("Send comment");
  await article.waitForTimeout(500);
  expect(await db.link.count({ where: { ownerId } })).toBe(0);
  await press(CHANGED);
  await press("Send comment");
  await expect.poll(text).toContain("Comment sent");
  expect(
    await db.linkCollection.count({ where: { collectionId: collection.id } }),
  ).toBe(1);

  // A reply asks again too when the readers shown with it change.
  await press(MARKER);
  await press("Keep this private");
  await expect.poll(text).toContain("Shared with Film club");
  for (let i = 0; i < 3; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("My reply");
  const replies = () =>
    db.comment.count({ where: { authorId: ownerId, text: "My reply" } });
  for (const [next, shown] of [
    [{ name: "Reading circle" }, "Shared with Reading circle"],
    [{ visibility: "PRIVATE" }, "Only you"],
    // Back to the readers it was first written for.
    [{ name: "Film club", visibility: "SHARED" }, "Shared with Film club"],
  ] as const) {
    await change(next);
    await press("Send reply");
    await expect.poll(text).toContain(shown);
    expect(await text()).toContain(CHANGED);
    await press("Send reply");
    await article.waitForTimeout(500);
    expect(await replies()).toBe(0);
    await press(CHANGED);
  }
  await press("Send reply");
  await expect.poll(text).toContain("Reply sent");
  expect(await replies()).toBe(1);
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
  const grant = await invite(db, link.id, reader.email);
  const add = async (
    text: string,
    parentId?: string,
    passage: string | null = quote,
  ) => {
    const comment = await db.comment.create({
      data: {
        text,
        parentId,
        quote: parentId ? null : passage,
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
  const { article, labels, sync, calls, text } = clipper;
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
  await expect.poll(text).toContain("Carol");
  await article.keyboard.press("Tab"); // Discuss this page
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

test("a page note opens, clears and takes a reply on the page", async ({
  clipper,
  db,
}) => {
  test.setTimeout(75_000);
  const { article, sync, press, text, worker, calls } = clipper;
  const reader = await signIn(article.context(), db);
  const { link, add } = await share(db, reader, []);
  const note = await add("A note on the whole page", undefined, null);
  const seen = await add("Already read", note.id);
  const old = await add("Pointed out again", note.id);
  // Inbox messages that aren't unread comments: a passage without a note, and
  // a pointer to a comment that was read before.
  const bare = await add("");
  const pointer = await db.notification.create({
    data: { userId: reader.id, entityId: old.id, type: "DISCUSSION_SHARED" },
  });
  const mark = (id: string, isRead: boolean) =>
    db.notification.update({ where: { id }, data: { isRead } });
  await mark(seen.notice, true);
  await mark(old.notice, true);
  await sync();
  await expect.poll(text).toContain("3 comments, 1 unread. " + MARKER);

  // Nothing of it survives in a page that Chrome keeps for the Back button.
  await press(MARKER);
  await expect.poll(text).toContain("Page note by Carol");
  const transition = (type: string) =>
    article.evaluate(
      (type) =>
        window.dispatchEvent(
          new PageTransitionEvent(type, { persisted: true }),
        ),
      type,
    );
  await transition("pagehide");
  await expect.poll(text).not.toContain("Page note by Carol");
  expect(await text()).not.toContain(MARKER);
  await transition("pageshow");

  await press(MARKER);
  await press(quote);
  await expect.poll(() => isRead(db, bare.notice)).toBe(true);
  expect(await isRead(db, pointer.id)).toBe(false);
  await article.keyboard.press("Escape");
  await press(MARKER);
  await press("A note on the whole page");
  await expect.poll(text).toContain("Reply to this page note");
  await expect.poll(() => isRead(db, note.notice)).toBe(true);
  expect(await isRead(db, pointer.id)).toBe(true);
  // Marking a comment unread that was read before the panel opened also lasts.
  await mark(seen.notice, false);
  // This reply arrives while the panel is refreshing.
  const gate = (delayed?: string) =>
    worker.evaluate((delayed) => {
      const scope = globalThis as unknown as Recorder;
      scope.delayed = delayed;
      if (!delayed) scope.release?.();
    }, delayed);
  const before = (await calls()).length;
  await gate("comment.getByLinkId");
  await expect
    .poll(
      () =>
        worker.evaluate(() => !!(globalThis as unknown as Recorder).release),
      { timeout: 20_000 },
    )
    .toBe(true);
  // The unread state must be read after the comments, never alongside.
  await article.waitForTimeout(300);
  const since = (await calls()).slice(before).map((c) => c.url);
  expect(since.join()).toContain("comment.getByLinkId");
  expect(since.join()).not.toMatch(/links\.forPage[^,]*linkId/);
  const later = await add("Later", note.id);
  await gate();
  await expect
    .poll(() => isRead(db, later.notice), { timeout: 20_000 })
    .toBe(true);
  expect(await isRead(db, seen.notice)).toBe(false);

  // Open discussion, then Reply after each of four comments, then the editor.
  for (let i = 0; i < 9; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("My answer");
  // The marker doesn't throw the draft away.
  await press(MARKER);
  await expect.poll(text).toContain("Send your draft or close it first.");
  await press("Send reply");
  await expect.poll(text).toContain("Reply sent");
  const reply = await db.comment.findFirstOrThrow({
    where: { linkId: link.id, authorId: reader.id },
  });
  expect(reply).toMatchObject({ text: "My answer", parentId: note.id });
});

test("an unsent reply survives the marker and losing an overlapping highlight", async ({
  clipper,
  db,
}) => {
  test.setTimeout(90_000);
  const { article, sync, press, text, worker } = clipper;
  const reader = await signIn(article.context(), db);
  // The newest link comes first.
  const second = await share(db, reader, ["Second topic"]);
  const first = await share(db, reader, ["First topic"]);
  // The quote must appear once to be marked without a saved range.
  await article.unroute(isArticle);
  await article.route(isArticle, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Article</title><p>" + quote,
    }),
  );
  await sync();
  await article.goto(url);
  await expect.poll(text).toContain(MARKER);
  await article.locator("p").click({ position: { x: 30, y: 7 } });
  await expect.poll(text).toContain("Reply to Carol");
  await expect.poll(text).toContain("Overlapping highlights (2)");
  // From the chosen highlight: Open discussion, the author, Reply, the editor.
  for (let i = 0; i < 4; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("Not sent yet");
  await expect.poll(text).toContain("Not sent yet");
  for (let i = 0; i < 4; i++) await article.keyboard.press("Shift+Tab");
  await article.keyboard.press("ArrowDown");
  await expect.poll(text).not.toContain("Not sent yet");
  await press(MARKER);
  await expect.poll(text).toContain("Send your draft or close it first.");
  // The marker comes first, then Close, then the highlight picker.
  await article.keyboard.press("Tab");
  await article.keyboard.press("Tab");
  await article.keyboard.press("ArrowUp");
  await expect.poll(text).toContain("Not sent yet");

  // The other highlight goes while the reply is being sent.
  const hold = (pattern?: string) =>
    worker.evaluate((pattern) => {
      const scope = globalThis as unknown as Recorder;
      scope.held = pattern;
      const resume = scope.release;
      scope.release = undefined;
      resume?.();
    }, pattern);
  await hold("comment.create");
  await press("Send reply");
  await expect
    .poll(() =>
      worker.evaluate(() => !!(globalThis as unknown as Recorder).release),
    )
    .toBe(true);
  await db.linkInvitation.delete({ where: { id: second.grant.id } });
  await sync();
  await expect.poll(text).not.toContain("Overlapping highlights");
  await hold();
  await expect.poll(text).toContain("Reply sent");
  const reply = await db.comment.findFirstOrThrow({
    where: { authorId: reader.id },
  });
  expect(reply).toMatchObject({
    text: "Not sent yet",
    linkId: first.link.id,
    parentId: first.comments[0]?.id,
  });

  // The chosen highlight goes, and the page can't be looked up again.
  const third = await share(db, reader, ["Third topic"]);
  await sync();
  await expect.poll(text).toContain("3 comments");
  await article.locator("p").click({ position: { x: 30, y: 7 } });
  await expect.poll(text).toContain("Overlapping highlights (2)");
  await article.keyboard.press("ArrowDown");
  await expect.poll(text).toContain("Not sent yet"); // the reply just sent
  for (let i = 0; i < 6; i++) await article.keyboard.press("Tab");
  await article.keyboard.insertText("Still writing");
  await expect.poll(text).toContain("Still writing");
  for (let i = 0; i < 6; i++) await article.keyboard.press("Shift+Tab");
  await article.keyboard.press("ArrowUp");
  await expect.poll(text).not.toContain("Still writing");
  await hold("links.forPage.*highlights");
  await db.linkInvitation.delete({ where: { id: third.grant.id } });
  await expect.poll(text, { timeout: 20_000 }).toContain("Still writing");
  await hold();
});

test("unrelated pages never reach the app, also inside a single-page app", async ({
  clipper,
  db,
}) => {
  const { article, labels, sync, pages, calls, worker, text } = clipper;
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
  const other = "http://127.0.0.1/article?id=2";
  await article.evaluate((to) => history.pushState(null, "", to), other);
  await expect.poll(async () => (await asked()).at(-1)).toBe(other);
  await article.waitForTimeout(700);
  expect(await calls()).toHaveLength(1);
  expect(await text()).not.toContain(MARKER);
  await article.goBack();
  await expect.poll(labels).toContain("1 comment, 1 unread. " + MARKER);
});

test("the 15-minute sync updates an open page after sharing and revoking", async ({
  clipper,
  db,
}) => {
  const { article, sync, pages, press, worker, text } = clipper;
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
  // An open list also picks up what is added.
  const mentions = async () => (await text()).split("Shared by Carol").length;
  const before = await mentions();
  const more = await share(db, reader, ["Added later"]);
  await sync();
  await expect.poll(text).toContain("2 comments, 2 unread. " + MARKER);
  await expect.poll(mentions).toBeGreaterThan(before);
  await db.linkInvitation.delete({ where: { id: more.grant.id } });
  await db.linkInvitation.delete({ where: { id: again.grant.id } });
  await sync();
  await expect.poll(text).toContain("0 comments. " + MARKER);
  await expect.poll(text).toContain("No discussions yet");
  expect(await text()).not.toContain("Shared by Carol");

  // Revoked notes go even if the list can't be loaded again.
  const gone = await share(db, reader, ["Revoked offline"]);
  await sync();
  await expect.poll(text).toContain("Shared by Carol");
  await db.linkInvitation.delete({ where: { id: gone.grant.id } });
  await worker.evaluate(() => {
    (globalThis as unknown as Recorder).held = "comment.getByLinkId";
  });
  await sync();
  await expect.poll(text).not.toContain("Shared by Carol");
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder;
    scope.held = undefined;
    scope.release?.();
  });

  // Shared and revoked between two syncs, so the marker never knew about it.
  await article.keyboard.press("Escape");
  const brief = await share(db, reader, ["Briefly shared"]);
  await press(MARKER);
  await expect.poll(text).toContain("Shared by Carol");
  await db.linkInvitation.delete({ where: { id: brief.grant.id } });
  await sync();
  await expect.poll(text).not.toContain("Shared by Carol");
});

test("signing out or switching accounts ends the previous reader's work", async ({
  clipper,
  db,
}) => {
  const { article, labels, sync, pages, press, worker, calls, text } = clipper;
  const context = article.context();
  const openApp = async () => {
    const app = await context.newPage();
    await app.goto(process.env.NEXTAUTH_URL!);
    await app.close();
    await article.bringToFront();
  };
  const alice = await signIn(context, db);
  const { link, comments } = await share(db, alice, ["Topic"]);
  // Each reader also has a page of their own, and nobody else's.
  const own = async (reader: { id: string }, path: string) => {
    await db.link.create({
      data: { url: "http://127.0.0.1/" + path, ownerId: reader.id },
    });
    return [
      await fingerprint(url),
      await fingerprint("http://127.0.0.1/" + path),
    ].sort();
  };
  const listed = async () => (await pages()).sort();
  const aliceList = await own(alice, "alice");
  const startReply = async () => {
    await press(MARKER);
    await expect.poll(text).toContain("Carol");
    await article.keyboard.press("Tab"); // Discuss this page
    await article.keyboard.press("Tab");
    await article.keyboard.press("Enter");
    await expect.poll(labels).toContain("Reply to this highlight");
    for (let i = 0; i < 3; i++) await article.keyboard.press("Tab");
    await article.keyboard.insertText("Written by the previous reader");
  };
  await sync();
  await expect.poll(listed).toEqual(aliceList);
  await expect.poll(text).toContain(MARKER);
  await startReply();

  // Alice's reply is waiting for an answer she was entitled to. Bob can comment
  // here too, so only the worker stops it from going further.
  await worker.evaluate(() => {
    // Only the lookup for this link, the last step before the reply is sent.
    (globalThis as unknown as Recorder).held = "links.forPage.*linkId";
  });
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  await expect
    .poll(() =>
      worker.evaluate(() => !!(globalThis as unknown as Recorder).release),
    )
    .toBe(true);
  const bob = await signIn(context, db, "Bob");
  await invite(db, link.id, bob.email);
  const bobList = await own(bob, "bob");
  await openApp();
  await expect.poll(text).toContain("Your HighlightClub account changed.");
  expect(await text()).not.toContain("Reply to this highlight");
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder;
    scope.held = undefined;
    scope.release?.();
  });
  await expect.poll(text).toContain("1 comment. " + MARKER);
  expect(await listed()).toEqual(bobList);
  await article.waitForTimeout(700); // for the released reply to go on
  expect((await calls()).map((c) => c.name)).not.toContain("comment.create");

  // Dana signs in without any app page loading. The server refuses the reply.
  await startReply();
  const waiting = (key: "release" | "read") =>
    expect
      .poll(() =>
        worker.evaluate(
          (key) => !!(globalThis as unknown as Recorder)[key],
          key,
        ),
      )
      .toBe(true);
  const open = (key: "release" | "read") =>
    worker.evaluate((key) => {
      const scope = globalThis as unknown as Recorder;
      const resume = scope[key];
      scope[key] = undefined;
      resume?.();
    }, key);
  // Hold an answer with Bob's list, and the moment his list is being cleared.
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder;
    scope.release = undefined;
    scope.held = "links.fingerprints";
    const area = chrome.storage.local;
    const get = area.get.bind(area);
    const lists: string[][] = (scope.lists = []);
    area.onChanged.addListener(({ pages }) => {
      if (pages) lists.push(pages.newValue);
    });
    area.get = async (key) => {
      if (key === "reader") {
        area.get = get;
        await new Promise<void>((resolve) => (scope.read = resolve));
      }
      return get(key);
    };
  });
  await sync();
  await waiting("release");
  const dana = await signIn(context, db, "Dana");
  await invite(db, link.id, dana.email);
  await article.keyboard.press("Tab");
  await article.keyboard.press("Enter");
  // Bob's late answer arrives in the middle of the clear and must not undo it.
  // Everything of his goes before Dana's list arrives, if it ever does.
  await waiting("read");
  await open("release");
  await article.waitForTimeout(300);
  await open("read");
  await waiting("release");
  expect(
    await worker.evaluate(() => (globalThis as unknown as Recorder).lists),
  ).toEqual([[]]);
  await expect.poll(text).not.toContain("Reply to this highlight");
  await expect.poll(text).not.toContain(MARKER);
  await worker.evaluate(() => {
    const scope = globalThis as unknown as Recorder;
    scope.held = undefined;
    scope.release?.();
  });
  await expect.poll(text).toContain(MARKER);
  expect(
    await db.comment.findMany({
      where: { linkId: link.id },
      select: { id: true },
    }),
  ).toEqual([{ id: comments[0]?.id }]);

  expect(await pages()).not.toEqual([]);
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
  test.setTimeout(75_000);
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
  for (const kind of [
    "edge",
    "shadow",
    "late",
    "closed",
    "iframe",
    "frame",
    "script",
  ] as const) {
    const obstacle = await article.evaluate(
      async ({ kind, home }) => {
        const frame = kind === "iframe" || kind === "frame";
        const shadow = ["shadow", "late", "closed"].includes(kind);
        const el = document.createElement(frame ? "iframe" : "div");
        el.id = "obstacle";
        // A few pixels wide or only touching the edge: easy to miss by sampling.
        const spot =
          kind === "edge"
            ? [home.x - 40, home.y - 30, 60, 34]
            : shadow
              ? [home.x + home.width / 4 - 3, home.y + 4, 6, 12]
              : kind === "script"
                ? [home.x + home.width - 20, home.y + 5, 12, 10]
                : kind === "frame"
                  ? [innerWidth / 3, 0, (innerWidth * 2) / 3, innerHeight]
                  : [
                      home.x - 20,
                      home.y - 10,
                      home.width + 20,
                      home.height + 20,
                    ];
        const [x, y, width, height] = spot;
        const style = `position:fixed;padding:0;border:0;left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
        document.body.append(el);
        if (frame) {
          el.tabIndex = -1;
          el.style.cssText = style;
        } else if (kind === "script") {
          // Clickable through a parent that takes up no space itself.
          el.style.cssText = "display:contents;cursor:pointer";
          el.attachShadow({ mode: "closed" }).innerHTML =
            `<div style="${style}"></div>`;
        } else {
          // A widget that builds itself after the marker has looked at it.
          if (kind === "late") await new Promise((r) => setTimeout(r, 1500));
          const mode = kind === "closed" ? "closed" : "open";
          const root = shadow ? el.attachShadow({ mode }) : el;
          root.innerHTML = `<button style="${style}"></button>`;
        }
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

  // Clicks pass through these, so there is nothing to step aside for.
  await article.evaluate(() => {
    const strip = document.createElement("div");
    strip.style.cssText =
      "position:fixed;inset:0 0 0 auto;width:80px;cursor:pointer;pointer-events:none";
    document.body.append(strip);
    const button = document.createElement("button");
    button.tabIndex = -1; // keep the marker first in the tab order
    button.style.cssText = strip.style.cssText;
    document.body.append(button);
  });
  await article.waitForTimeout(1500);
  expect(await at()).toEqual(home);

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
  const { article, sync, press, text } = clipper;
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
    return (await text()).includes(MARKER);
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
  await expect.poll(text).not.toContain(MARKER);
  expect(await visible(one)).toBe(false);
  expect(await visible(two)).toBe(true);

  await article.goto(one);
  const popup = await openPopup(clipper, article);
  const here = popup.getByLabel("Show on 127.0.0.1");
  await expect(here).not.toBeChecked();
  await here.check();
  await expect.poll(text).toContain(MARKER);

  expect(await visible(two)).toBe(true);
  await press(MARKER);
  await press("Hide on all sites");
  await expect.poll(text).not.toContain(MARKER);
  expect(await visible(two)).toBe(false);
  expect(await visible(one)).toBe(false);
  await article.bringToFront();
  await popup.reload();
  await popup.getByLabel("Show on all sites").check();
  await expect.poll(text).toContain(MARKER);
  expect(await visible(one)).toBe(true);
});

import { chromium, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { cpSync } from "node:fs";
import { basename } from "node:path";
import { test as base, expect, isolate, liveUpdates, signIn } from "./fixtures";

const url = "http://127.0.0.1/article";
const quote = "A page worth remembering.";
type Clipper = {
  article: Page;
  popupURL: string;
  labels: () => Promise<string[]>;
};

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
    for (const file of ["src/lib/threads.ts", "src/lib/brand.ts"])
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
      const article = context.pages()[0] ?? (await context.newPage());
      // A repeated quote requires the clipper to restore the saved DOM range.
      await article.route(url, (route) =>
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
      await provide({ article, popupURL, labels });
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

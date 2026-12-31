import { randomUUID } from "node:crypto";
import { test, expect, signIn, googleSignIn } from "./fixtures";

test("privacy and support are public and reachable from the account menu", async ({
  page,
  db,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const privacy = page.getByRole("link", { name: "Privacy", exact: true });
  await privacy.click();
  await expect(page).toHaveURL("/privacy");
  await expect(
    page.getByRole("heading", { name: "Privacy policy" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Limited use" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "private support" }).click();
  await expect(page).toHaveURL("/support#privacy");
  await expect(
    page.getByRole("heading", { name: "Private support" }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.getByRole("link", { name: "Library", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
  await signIn(page.context(), db);
  await page.reload();
  await page.getByRole("button", { name: "Account and tools" }).click();
  await privacy.click();
  await expect(
    page.getByRole("heading", { name: "Privacy policy" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "HighlightClub home" }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
});

test("the free Chrome guide and web alternative work without a session", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Chrome extension" }).click();
  await expect(page).toHaveURL("/chrome");
  await expect(
    page.getByRole("heading", { name: "HighlightClub for Chrome" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download ZIP" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/francisbrero/Knotion/releases/latest/download/highlightclub-chrome.zip",
  );
  await expect(page.getByLabel("Chrome extensions address")).toHaveValue(
    "chrome://extensions",
  );
  await expect(
    page.getByRole("link", { name: "Save to HighlightClub" }),
  ).toHaveAttribute("href", /^javascript:/);
  await expect(page.getByRole("link", { name: "Watch demo" })).toHaveAttribute(
    "href",
    "/highlightclub-sharing.mp4",
  );
  await page.setViewportSize({ width: 320, height: 680 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByRole("link", { name: "web app" }).click();
  await expect(
    page.getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
});

test("Google sign-in creates an account and signing out ends the session", async ({
  page,
  db,
  baseURL,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveTitle("Library · HighlightClub");
  await expect(
    page.getByRole("heading", { name: "Sign in to HighlightClub" }),
  ).toBeVisible();
  const login = page.getByRole("button", { name: "Sign in with Google" });
  await expect(login).toBeVisible();
  await expect(page.getByRole("button", { name: "Save link" })).toHaveCount(0);
  const code = randomUUID();
  await googleSignIn(page, baseURL, code);
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "HighlightClub home" }),
  ).toBeVisible();
  await expect(page).toHaveURL("/dashboard");
  const { id } = await db.user.findUniqueOrThrow({
    where: { email: code + "@example.test" },
  });
  await page.goto("/");
  await expect(page).toHaveURL("/dashboard");
  await page.getByRole("button", { name: "Account and tools" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(login).toBeVisible();
  await expect(page).toHaveTitle("HighlightClub");
  await expect(
    page.getByRole("heading", {
      name: "A book club for the best parts of the web.",
    }),
  ).toBeVisible();
  expect(await db.session.count({ where: { userId: id } })).toBe(0);
  await page.reload();
  await expect(login).toBeVisible();
});

test("save, edit, annotate and find a private page, then undo an archive", async ({
  page,
  db,
}) => {
  await signIn(page.context(), db);
  await page.goto("/dashboard");
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
  await page.keyboard.press("n");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("URL").fill("https://user:pass@example.test/");
  await dialog.getByRole("button", { name: "Save link" }).click();
  await expect(dialog.getByRole("alert")).toContainText(
    "without login details",
  );
  await dialog.getByLabel("URL").fill("http://127.0.0.1/reading");
  await dialog.getByLabel("Title").fill("Original title");
  await dialog.getByLabel("Tags").fill("#design, reading, design");
  await dialog.getByRole("button", { name: "Save link" }).click();
  await page.getByRole("heading", { name: "Original title" }).click();
  await expect(page.getByRole("link", { name: "#design" })).toHaveCount(1);
  await page.getByRole("button", { name: "Edit link" }).click();
  await dialog.getByLabel("Title").fill("Reading notes");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { name: "Reading notes" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add highlight" }).click();
  const passage = dialog.getByPlaceholder("Paste text from the original page…");
  await passage.fill("  a selected phrase appears here   ");
  await passage.evaluate((field: HTMLTextAreaElement) =>
    field.setSelectionRange(4, 18),
  );
  await passage.press("Shift+ArrowRight");
  await expect(
    dialog.getByText(/will be saved with your selection/),
  ).toBeVisible();
  await dialog.getByLabel("Add a note").fill("Look for the blueprints");
  await expect(dialog.getByText("Only you")).toBeVisible();
  await dialog.getByRole("button", { name: "Save highlight" }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.locator("blockquote mark")).toHaveText("selected phrase");
  await expect(page.getByText("Look for the blueprints")).toBeVisible();

  await page.getByRole("link", { name: "Highlights", exact: true }).click();
  await expect(page).toHaveURL("/dashboard/highlights");
  await expect(page.locator("blockquote mark")).toHaveText("selected phrase");
  await page.getByRole("heading", { name: "Reading notes" }).click();
  await expect(page).toHaveURL(/focus=/);
  await page.keyboard.press("/");
  await dialog.getByRole("searchbox").fill("blueprints");
  await dialog.getByRole("button", { name: "Search" }).click();
  await expect(
    page.getByRole("heading", { name: /Search results/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Reading notes" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Main" })
    .getByText("Library")
    .click();
  await expect(page).toHaveURL("/dashboard");
  await page.getByRole("button", { name: "Archive · Reading notes" }).click();
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("heading", { name: "Reading notes" }).click();
  await expect(page.locator("blockquote mark")).toHaveText("selected phrase");
});

test("load more preserves earlier pages and filters match the chosen tag", async ({
  page,
  db,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  await db.link.createMany({
    data: Array.from({ length: 30 }, (_, i) => ({
      url: `http://127.0.0.1/essay/${i}`,
      title: `Essay ${i}`,
      ownerId,
    })),
  });
  await db.link.create({
    data: {
      title: "Essay on architecture",
      url: "http://127.0.0.1/architecture",
      ownerId,
      tags: { create: { tag: { create: { name: "Architecture", ownerId } } } },
    },
  });
  await page.goto("/dashboard");
  const stories = page.getByRole("heading", { name: /^Essay / });
  await expect(stories).toHaveCount(30);
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(stories).toHaveCount(31);
  expect(new Set(await stories.allTextContents()).size).toBe(31);
  await page.getByRole("button", { name: "Sort links, Newest first" }).click();
  await page.getByRole("link", { name: "Title A–Z" }).click();
  await expect(stories.first()).toHaveText("Essay 0");
  await page
    .getByRole("button", { name: "Filter by collection or tag" })
    .click();
  await page.getByRole("link", { name: "#Architecture" }).click();
  await expect(stories).toHaveText(["Essay on architecture"]);
});

test("the bookmarklet encodes a page and deleting the saved link requires confirmation", async ({
  page,
  db,
}) => {
  await signIn(page.context(), db);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Account and tools" }).click();
  await page.getByText("Save from your browser").click();
  await expect(
    page.getByRole("link", { name: "HighlightClub Chrome extension" }),
  ).toHaveAttribute("href", "/chrome");
  const bookmark = await page
    .getByRole("link", { name: "Save to HighlightClub" })
    .getAttribute("href");
  if (!bookmark?.startsWith("javascript:")) throw Error("Missing bookmarklet");

  // Use the actual bookmarklet from the account menu on a local article.
  const url = "http://127.0.0.1/story?key=a%20b&part=2#text";
  const title = "Café & library";
  await page.route("http://127.0.0.1/story**", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><title>${title}</title><a>Bookmark</a>`,
    }),
  );
  await page.goto(url);
  await page.locator("a").evaluate((a: HTMLAnchorElement, href) => {
    a.href = href;
  }, bookmark);
  const popup = page.context().waitForEvent("page");
  await page.getByRole("link", { name: "Bookmark" }).click();
  const editor = await popup;
  await expect(editor.getByLabel("URL")).toHaveValue(url);
  await expect(editor.getByLabel("Title")).toHaveValue(title);
  await editor.getByRole("button", { name: "Save link" }).click();
  await expect(
    editor.getByRole("heading", { name: "Link saved" }),
  ).toBeVisible();

  await page.goto("/dashboard");
  await page.getByRole("heading", { name: title }).click();
  const edit = page.getByRole("button", { name: "Edit link" });
  const remove = page.getByRole("button", { name: "Delete link" });
  await edit.click();
  await remove.click();
  const confirm = page.getByRole("dialog", { name: "Delete this link?" });
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await edit.click();
  await remove.click();
  await confirm.getByRole("button", { name: "Delete link" }).click();
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Your reading list is empty")).toBeVisible();
});

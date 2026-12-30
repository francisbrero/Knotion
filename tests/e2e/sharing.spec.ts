import { test, expect, signIn, liveUpdates } from "./fixtures";

test("live updates require a session and the reader’s own private channel", async ({
  page,
  db,
  guest,
}) => {
  const subscribe = (id: string) =>
    page.request.post("/api/pusher/auth", {
      form: { socket_id: "1.2", channel_name: "private-user-" + id },
    });
  expect((await subscribe(guest.id)).status()).toBe(401);
  const owner = await signIn(page.context(), db);
  expect((await subscribe(guest.id)).status()).toBe(403);
  const own = await subscribe(owner.id);
  expect(own.status()).toBe(200);
  expect(own.headers()["cache-control"]).toBe("no-store");
});

test("viewers need to accept an invitation and lose access on removal", async ({
  page,
  db,
  guest,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  await db.collection.create({ data: { ownerId, name: "Secret plans" } });
  await page.goto("/dashboard/collections");
  await page.getByRole("button", { name: "New collection" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Design studio");
  await dialog.getByLabel("Access").selectOption("SHARED");
  await dialog.getByRole("button", { name: "Create collection" }).click();

  const access = page.getByRole("button", {
    name: "Manage access to Design studio",
  });
  await access.click();
  await dialog.getByLabel("Google email").fill(guest.email);
  await dialog.getByLabel("Permission").selectOption("VIEW");
  await dialog.getByRole("button", { name: "Invite to collection" }).click();
  await expect(dialog.getByText("Pending · Can view")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Save link" }).click();
  await dialog.getByLabel("URL").fill("http://127.0.0.1/studio");
  await dialog.getByLabel("Title").fill("Selected reading");
  await dialog.getByLabel("Tags").fill("internal");
  await dialog
    .getByRole("button", { name: "Choose multiple collections" })
    .click();
  await dialog.getByLabel("Secret plans · Private").check();
  await dialog.getByLabel("Design studio · Shared").check();
  await expect(
    dialog.getByText(/Invited readers can see the link/),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Save link" }).click();
  await page.getByRole("heading", { name: "Selected reading" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Selected reading" }),
  ).toBeVisible();

  const reader = guest.page;
  const denied = reader.getByRole("heading", { name: "Link unavailable" });
  await reader.goto(page.url());
  await expect(denied).toBeVisible();
  const subscribed = await liveUpdates(reader.context());
  await reader.goto("/inbox");
  await subscribed("private-user-" + guest.id);
  await reader.getByRole("button", { name: "Accept" }).click();
  await reader.getByRole("heading", { name: "Selected reading" }).click();
  await expect(reader.getByText("You have view-only access.")).toBeVisible();
  await expect(reader.getByRole("textbox")).toHaveCount(0);
  await expect(reader.getByRole("button", { name: "Edit link" })).toHaveCount(
    0,
  );
  await expect(reader.getByText(/Secret plans|#internal/)).toHaveCount(0);

  await page.goto("/dashboard/collections");
  await access.click();
  await expect(dialog.getByText("Joined · Can view")).toBeVisible();
  await dialog.getByRole("button", { name: "Remove" }).click();
  await dialog.getByRole("button", { name: "Confirm removal" }).click();
  await expect(page.getByText("Access removed")).toBeVisible();
  await expect(denied).toBeVisible();
  await expect(reader.getByText("Selected reading")).toHaveCount(0);
  await reader.reload();
  await expect(denied).toBeVisible();
});

test("a shared reply arrives live and the owner responds from the mobile Inbox", async ({
  page,
  db,
  guest,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  const shared = await db.collection.create({
    data: {
      ownerId,
      name: "Book club",
      visibility: "SHARED",
      invitations: {
        create: {
          inviteeEmail: guest.email,
          role: "COMMENT",
          acceptedAt: new Date(),
        },
      },
    },
  });
  const link = await db.link.create({
    data: {
      ownerId,
      title: "Urban design",
      url: "http://127.0.0.1/live",
      collections: { create: { collectionId: shared.id } },
      comments: {
        create: {
          authorId: ownerId,
          quote: "A short passage",
          text: "What do you think?",
        },
      },
    },
  });
  const subscribed = await liveUpdates(page.context());
  await page.goto("/dashboard/" + link.id);
  await expect(page.getByText("What do you think?")).toBeVisible();
  await subscribed("private-user-" + ownerId);

  const reader = guest.page;
  await reader.goto("/dashboard/" + link.id);
  await reader.getByRole("button", { name: "Reply to Alice" }).click();
  const reply = reader.getByRole("textbox", { name: "Write a reply…" });
  await reply.fill("Add more green space");
  await reply.press("Control+Enter");
  await expect(reader.getByText("Add more green space")).toBeVisible();
  await expect(page.getByText("Add more green space")).toBeVisible();
  await expect(page.locator(".unread-count")).toHaveText("1");
  await page.getByRole("link", { name: /Inbox/ }).click();
  const mark = page.getByRole("button", { name: "Mark all as read" });
  await mark.click();
  await expect(mark).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(mark).toBeVisible();

  await page.setViewportSize({ width: 390, height: 820 });
  const message = page.getByRole("link", { name: /Add more green space/ });
  await message.click();
  const draft = page.getByRole("textbox", { name: "Write a reply…" });
  await draft.fill("Let’s plant trees");
  await page.getByRole("link", { name: "Back to Inbox" }).click();
  await message.click();
  await expect(draft).toHaveValue("Let’s plant trees");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("Let’s plant trees")).toBeVisible();
  await reader.reload();
  await expect(reader.getByText("Let’s plant trees")).toBeVisible();
});

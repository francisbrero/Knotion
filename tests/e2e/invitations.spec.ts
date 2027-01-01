import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { test, expect, googleSignIn, signIn, liveUpdates } from "./fixtures";

type Mail = {
  delivery_key: string;
  payload: {
    to: string[];
    from: string;
    text: string;
    html: string;
    subject: string;
  };
};
async function mail(db: PrismaClient, email: string) {
  return db.$queryRaw<Mail[]>`
    SELECT payload, delivery_key FROM test_mail WHERE payload->'to'->>0 = ${email}
  `;
}

async function invitationUrl(
  db: PrismaClient,
  base: string | undefined,
  email: string,
  id: string,
) {
  await expect.poll(async () => (await mail(db, email)).length).toBe(1);
  const [message] = await mail(db, email);
  if (!message) throw new Error("Invitation email missing");
  expect(message.delivery_key).toBe("knotion-invite-" + id);
  const { payload } = message;
  expect(payload.from).toBe("HighlightClub <invites@example.test>");
  expect(payload.subject).toBe(
    "You’re invited to read together on HighlightClub",
  );
  expect(payload.text).toContain("Sign in to HighlightClub");
  expect(payload.html).toContain("Sign in to HighlightClub");
  expect(payload.to).toEqual([email]);
  expect(payload.text).toContain("Alice shared");
  expect(payload.text).toContain("Google account");
  const href = /href="([^"]+)"/.exec(payload.html)?.[1];
  const expected = base + "/invite/" + id;
  expect(href).toBe(expected);
  expect(payload.text).toContain(expected);
  expect(JSON.stringify(payload)).not.toMatch(
    /PRIVATE|example\.org|e2e-resend/,
  );
  return expected;
}

// Without clipboard access, the copy button shows the link to copy by hand.
async function blockClipboard(page: Page) {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("Blocked")) },
    }),
  );
}

async function openFriendDialog(page: Page) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Account and tools" }).click();
  await page.getByRole("button", { name: "Invite a friend" }).click();
  return page.getByRole("dialog", { name: "Invite a friend" });
}

test("a new reader follows an emailed highlight through Google sign-in and acceptance", async ({
  page,
  db,
  guest,
  baseURL,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  const code = randomUUID();
  const email = code + "@example.test";
  const { id, comments } = await db.link.create({
    data: {
      ownerId,
      title: "PRIVATE article",
      url: "https://example.org/private-article",
      comments: {
        create: {
          authorId: ownerId,
          quote: "PRIVATE passage",
          text: "PRIVATE question",
        },
      },
    },
    include: { comments: true },
  });
  await page.goto("/dashboard/" + id);
  await page.getByRole("button", { name: "Share highlight" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/New readers also get an email/)).toBeVisible();
  await dialog.getByLabel("Google email").fill(email.toUpperCase());
  await dialog.getByText("Add a message").click();
  await dialog.getByLabel("Invitation message").fill("PRIVATE invitation note");
  await dialog.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(dialog.getByText("Pending")).toBeVisible();
  const pending = await db.linkInvitation.findFirstOrThrow({
    where: { linkId: id, inviteeEmail: email },
  });
  const url = await invitationUrl(db, baseURL, email, pending.id);
  expect(await db.user.count({ where: { email } })).toBe(0);

  // A forwarded link cannot reveal the invitation or approve it for someone else.
  const reader = guest.page;
  await reader.goto(url);
  await expect(reader.getByText("Invitation unavailable")).toBeVisible();
  await expect(reader.getByText(/PRIVATE/)).toHaveCount(0);
  await reader.getByRole("button", { name: "Switch accounts" }).click();
  await googleSignIn(reader, baseURL, code);
  await expect(reader.getByText("PRIVATE invitation note")).toBeVisible();
  await expect(
    reader.getByText(/PRIVATE (article|question|passage)/),
  ).toHaveCount(0);
  expect(
    (await db.linkInvitation.findUniqueOrThrow({ where: { id: pending.id } }))
      .acceptedAt,
  ).toBeNull();
  await reader.getByRole("button", { name: "Accept" }).click();
  const passage = reader.locator(".passage.focused");
  await expect(passage.locator("mark")).toHaveText("PRIVATE passage");
  expect(new URL(reader.url()).searchParams.get("focus")).toBe(comments[0]?.id);
  await passage
    .getByRole("textbox", { name: "Write a reply…" })
    .fill("I read this passage.");
  await passage.getByRole("button", { name: "Send reply" }).click();
  await expect(passage.getByText("I read this passage.")).toBeVisible();
  // The draft matches too. It empties once the reply is saved, and leaving the
  // page before that cancels it.
  await expect(
    passage.getByRole("textbox", { name: "Write a reply…" }),
  ).toHaveValue("");
  await reader.goto(url);
  await expect(passage.getByText("I read this passage.")).toBeVisible();

  await dialog.getByRole("button", { name: "Remove " + email }).click();
  await dialog.getByRole("button", { name: "Confirm removal" }).click();
  await expect(dialog.getByText(email)).toHaveCount(0);
  await reader.goto(url);
  await expect(reader.getByText("Invitation unavailable")).toBeVisible();
  expect(await mail(db, email)).toHaveLength(1);
});

test("a mobile invitation to a reply opens its specific comment with view-only access", async ({
  page,
  guest,
  db,
  baseURL,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  const code = randomUUID();
  const email = code + "@example.test";
  const { id: linkId } = await db.link.create({
    data: {
      ownerId,
      title: "PRIVATE essay",
      url: "https://example.org/thread",
    },
  });
  const root = await db.comment.create({
    data: {
      authorId: ownerId,
      linkId,
      quote: "PRIVATE highlight",
      text: "First note",
    },
  });
  const reply = await db.comment.create({
    data: {
      authorId: ownerId,
      linkId,
      parentId: root.id,
      text: "PRIVATE reply",
    },
  });
  await page.setViewportSize({ width: 320, height: 610 });
  await page.goto("/dashboard/" + linkId);
  await page
    .locator(".comment.reply")
    .getByRole("button", { name: "Share comment" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Google email").fill(email);
  await dialog.getByLabel("Permission").selectOption("VIEW");
  await dialog.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(dialog.getByText("Invitation added to Inbox.")).toBeInViewport();
  await expect(dialog.getByText("Pending")).toBeInViewport();
  await expect(
    dialog.getByRole("button", { name: "Copy link" }),
  ).toBeInViewport();
  const invite = await db.linkInvitation.findFirstOrThrow({
    where: { linkId, inviteeEmail: email },
  });
  const url = await invitationUrl(db, baseURL, email, invite.id);
  const reader = guest.page;
  await reader.context().clearCookies();
  const subscribed = await liveUpdates(reader.context());
  await reader.goto(url);
  await googleSignIn(reader, baseURL, code);
  await expect(
    reader.getByText(/invited you to view an article/),
  ).toBeVisible();
  await expect(reader.getByText(/PRIVATE/)).toHaveCount(0);
  await reader.getByRole("button", { name: "Accept" }).click();
  await expect(reader.locator(".comment.target")).toContainText(
    "PRIVATE reply",
  );
  expect(new URL(reader.url()).searchParams.get("focus")).toBe(reply.id);
  await expect(reader.getByText("You have view-only access.")).toBeVisible();
  await expect(reader.getByRole("textbox")).toHaveCount(0);

  const joined = await db.user.findUniqueOrThrow({ where: { email } });
  await subscribed("private-user-" + joined.id);
  await dialog.getByLabel("Permission for " + email).selectOption("COMMENT");
  await expect(
    reader.getByText("Replying to Alice · PRIVATE reply"),
  ).toBeVisible();
  const response = reader.getByRole("textbox", { name: "Write a reply…" });
  await response.fill("Thanks for inviting me.");
  await response.press("Control+Enter");
  await expect(
    reader.locator(".comment p").filter({ hasText: "Thanks for inviting me." }),
  ).toBeVisible();
  const posted = await db.comment.findFirstOrThrow({
    where: { linkId, authorId: joined.id },
  });
  expect(posted.parentId).toBe(reply.id);
  expect(await mail(db, email)).toHaveLength(1);
});

test("a new reader's collection email opens the right invitation and can be revisited", async ({
  page,
  guest,
  db,
  baseURL,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  const code = randomUUID();
  const email = code + "@example.test";
  const collection = await db.collection.create({
    data: {
      name: "PRIVATE book club",
      visibility: "SHARED",
      ownerId,
      links: {
        create: {
          link: {
            create: {
              ownerId,
              title: "PRIVATE reading",
              url: "https://example.org/book",
            },
          },
        },
      },
    },
  });
  await blockClipboard(page);
  await page.goto("/dashboard/collections");
  await page
    .getByRole("button", { name: "Manage access to PRIVATE book club" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Google email").fill(email);
  await dialog.getByLabel("Permission").selectOption("VIEW");
  await dialog.getByRole("button", { name: "Invite to collection" }).click();
  await dialog.getByRole("button", { name: "Copy invitation link" }).click();
  const invite = await db.invitation.findFirstOrThrow({
    where: { collectionId: collection.id, inviteeEmail: email },
  });
  const url = await invitationUrl(db, baseURL, email, invite.id);
  await expect(dialog.getByLabel("Invitation link")).toHaveValue(url);
  const reader = guest.page;
  await reader.context().clearCookies();
  await reader.goto(url);
  await googleSignIn(reader, baseURL, code);
  await expect(reader.getByText("PRIVATE book club")).toBeVisible();
  await expect(reader.getByText("PRIVATE reading")).toHaveCount(0);
  await reader.getByRole("button", { name: "Accept" }).click();
  await expect(
    reader.getByRole("heading", { name: "PRIVATE reading" }),
  ).toBeVisible();
  await reader.goto(url);
  await expect(
    reader.getByRole("heading", { name: "PRIVATE reading" }),
  ).toBeVisible();
  expect(new URL(reader.url()).searchParams.get("collection")).toBe(
    collection.id,
  );
  expect(await mail(db, email)).toHaveLength(1);
});

test("existing readers get a live Inbox invitation and can share a specific comment back", async ({
  page,
  db,
  guest,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  const { id: linkId } = await db.link.create({
    data: {
      ownerId,
      title: "A shared essay",
      url: "https://example.org/essay",
      comments: { create: { authorId: ownerId, text: "What did you notice?" } },
    },
  });
  const reader = guest.page;
  const subscribed = await liveUpdates(reader.context());
  await reader.goto("/inbox");
  await expect(reader.getByText("You’re all caught up")).toBeVisible();
  await subscribed("private-user-" + guest.id);

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/dashboard");
  await page
    .getByRole("button", { name: "Share article · A shared essay" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Google email").fill(guest.email.toUpperCase());
  await dialog.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(dialog.getByText("Pending")).toBeVisible();
  await expect(reader.getByText("A shared essay")).toHaveCount(0);
  await reader.getByRole("button", { name: "Accept" }).click();
  await expect(
    reader.getByRole("heading", { name: "A shared essay" }),
  ).toBeVisible();
  await reader.getByRole("button", { name: "Reply to Alice" }).click();
  await reader
    .getByRole("textbox", { name: "Write a reply…" })
    .fill("The opening line.");
  await reader.getByRole("button", { name: "Send reply" }).click();
  const reply = reader
    .locator(".comment")
    .filter({ hasText: "The opening line." });
  await reply.getByRole("button", { name: "Share comment" }).click();
  const forward = reader.getByRole("dialog");
  await expect(forward.getByLabel("Google email")).toHaveCount(0);
  await forward.getByLabel("Send to someone with access").selectOption(ownerId);
  await forward.getByRole("button", { name: "Send to Inbox" }).click();
  await expect(forward.getByRole("button", { name: "Sent" })).toBeVisible();
  await page.goto("/inbox");
  await page
    .getByRole("link", { name: /^Bob shared .*The opening line/ })
    .click();
  await expect(page.locator(".comment.target")).toContainText(
    "The opening line.",
  );
  expect(
    (await db.linkInvitation.findFirstOrThrow({ where: { linkId } }))
      .acceptedAt,
  ).not.toBeNull();
  expect(await mail(db, guest.email)).toHaveLength(0);
});

test("a friend joins from an email that shares nothing", async ({
  page,
  guest,
  db,
  baseURL,
}) => {
  const { id: ownerId } = await signIn(page.context(), db);
  await db.link.create({
    data: { ownerId, title: "PRIVATE", url: "https://example.org/private" },
  });
  const dialog = await openFriendDialog(page);
  const code = randomUUID();
  const email = code + "@example.test";
  // Someone with an account gets the same answer, and no email.
  for (const address of [guest.email, email]) {
    await dialog.getByLabel("Google email").fill(address);
    await expect(dialog.getByRole("status")).toBeEmpty();
    await dialog.getByRole("button", { name: "Send invitation" }).click();
    await expect(dialog.getByRole("status")).toHaveText(
      "Invitation requested. We email friends who haven’t joined yet, once each.",
    );
  }
  await expect.poll(async () => (await mail(db, email)).length).toBe(1);
  expect(await mail(db, guest.email)).toHaveLength(0);
  const [message] = await mail(db, email);
  const { subject, text, html } = message!.payload;
  expect(subject).toBe("Join me on HighlightClub");
  expect(text).toContain("Alice invited you to join HighlightClub.");
  const href = /href="([^"]+)"/.exec(html)?.[1];
  expect(href).toBe(baseURL + "/");

  const reader = guest.page;
  await reader.context().clearCookies();
  await reader.goto(href!);
  await googleSignIn(reader, baseURL, code);
  await expect(reader).toHaveURL("/dashboard");
  await expect(reader.getByText("Your reading list is empty")).toBeVisible();
  await reader.getByRole("button", { name: "Account and tools" }).click();
  await expect(reader.getByRole("dialog").getByText(email)).toBeVisible();
});

test("without email delivery a reader copies the site link", async ({
  page,
  db,
  baseURL,
}) => {
  await signIn(page.context(), db);
  await blockClipboard(page);
  await page.route(/sharing\.emailEnabled/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    expect(body).toContain("[[true]]");
    await route.fulfill({
      response,
      body: body.replace("[[true]]", "[[false]]"),
    });
  });
  const dialog = await openFriendDialog(page);
  await expect(dialog.getByText("Email is off.")).toBeVisible();
  await expect(dialog.getByLabel("Google email")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Copy invitation link" }).click();
  await expect(dialog.getByLabel("Invitation link")).toHaveValue(baseURL + "/");
});

test("a reader whose dialog missed that email is off still gets the link", async ({
  page,
  db,
}) => {
  const { email } = await signIn(page.context(), db);
  // The refusal of the reader's own address, turned into the one for no email.
  await page.route(/sharing\.inviteFriend/, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    expect(body).toContain("BAD_REQUEST");
    await route.fulfill({
      response,
      body: body.replace("BAD_REQUEST", "PRECONDITION_FAILED"),
    });
  });
  const dialog = await openFriendDialog(page);
  await dialog.getByLabel("Google email").fill(email);
  await dialog.getByRole("button", { name: "Send invitation" }).click();
  await expect(
    dialog.getByRole("button", { name: "Copy invitation link" }),
  ).toBeVisible();
});

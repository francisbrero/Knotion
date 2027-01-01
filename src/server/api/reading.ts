import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
export type Viewer = Session["user"];

const idAndName = { id: true, name: true } as const;

// Every invitation stores the address the way readerEmail reads it.
export const inviteeEmail = z.string().trim().email().max(254).toLowerCase();

export function readerEmail(user: Viewer) {
  const email = user.email?.trim().toLowerCase();
  return email?.length ? email : null;
}

// Collection and article invitations use the same rules. An absent email must
// never turn into an omitted Prisma condition.
function acceptedBy(user: Viewer, write = false) {
  return {
    inviteeEmail: readerEmail(user) ?? { in: [] },
    acceptedAt: { not: null },
    ...(write && { role: { in: ["COMMENT", "EDIT"] } }),
  };
}

function invited(user: Viewer, write = false): Prisma.CollectionWhereInput {
  return { invitations: { some: acceptedBy(user, write) } };
}

export function accessible(user: Viewer, write = false): Prisma.LinkWhereInput {
  return {
    OR: [
      { ownerId: user.id },
      { invitations: { some: acceptedBy(user, write) } },
      { collections: { some: { collection: invited(user, write) } } },
    ],
  };
}

// A collection someone else can read, or has been invited to.
export const sharedCollection = {
  OR: [{ visibility: "SHARED" }, { invitations: { some: {} } }],
} satisfies Prisma.CollectionWhereInput;

// Inbox messages that point at a comment.
export const discussionNotices = [
  "NEW_COMMENT",
  "COMMENT_REPLY",
  "DISCUSSION_SHARED",
];

// Counted as a comment. A highlight without a note isn't one.
export const writtenFilter = {
  text: { not: "" },
} satisfies Prisma.CommentWhereInput;

// A shared link may also be in the owner's private folders. Never send those
// names, private tags or other invitees' email addresses to a guest.
export function linkSelect(user: Viewer) {
  return {
    id: true,
    url: true,
    title: true,
    description: true,
    imageUrl: true,
    author: true,
    ownerId: true,
    owner: { select: { name: true, image: true } },
    createdAt: true,
    archivedAt: true,
    _count: {
      select: {
        comments: { where: writtenFilter },
        // Owners must see pending access before writing a note. Guests
        // receive their own role below, never the size of the invite list.
        invitations: { where: { link: { ownerId: user.id } } },
      },
    },
    invitations: {
      where: acceptedBy(user),
      select: { role: true },
    },
    tags: {
      where: { tag: { ownerId: user.id } },
      select: { tag: { select: idAndName } },
    },
    collections: {
      where: { collection: { OR: [{ ownerId: user.id }, invited(user)] } },
      select: {
        collection: {
          select: {
            ...idAndName,
            visibility: true,
            _count: {
              select: {
                invitations: { where: { collection: { ownerId: user.id } } },
              },
            },
            invitations: {
              where: acceptedBy(user),
              select: { role: true },
            },
          },
        },
      },
    },
  } satisfies Prisma.LinkSelect;
}

export const highlightFilter = {
  parentId: null,
  OR: [{ quote: { not: null } }, { rangeSelector: { not: "" } }],
} satisfies Prisma.CommentWhereInput;

export const commentSelect = {
  id: true,
  text: true,
  quote: true,
  parentId: true,
  linkId: true,
  createdAt: true,
  author: { select: { ...idAndName, image: true } },
} satisfies Prisma.CommentSelect;

export const browseInput = z.object({
  search: z.string().trim().max(250).optional(),
  collection: z.string().optional(),
  tag: z.string().optional(),
  scope: z.enum(["saved", "archive", "shared", "all"]).default("saved"),
  sort: z.enum(["newest", "oldest", "title", "discussion"]).default("newest"),
  cursor: z.string().nullish(),
});
type Browse = z.infer<typeof browseInput>;

// All three feeds fetch one extra row. Its id starts the next (inclusive) page.
export function pagination({ cursor }: Pick<Browse, "cursor">, limit: number) {
  return {
    args: { take: limit + 1, cursor: cursor ? { id: cursor } : undefined },
    page: <T extends { id: string }>(rows: T[]) => ({
      items: rows.slice(0, limit),
      nextCursor: rows[limit]?.id,
    }),
  };
}

export function linkFilter(
  input: Browse,
  user: Viewer,
  highlights = false,
): Prisma.LinkWhereInput {
  // Sharing and joining a collection do not opt the invitee into the owner's archive.
  const own = { ownerId: user.id };
  const visible = { OR: [own, invited(user)] };
  const inCollection = (collection: Prisma.CollectionWhereInput) => ({
    collections: { some: { collection } },
  });
  const where: Prisma.LinkWhereInput[] = [
    highlights || input.scope === "shared" || input.scope === "all"
      ? accessible(user)
      : own,
  ];
  if (input.scope === "shared") {
    where.push({
      OR: [
        // Guests already passed accessible. Owners also see pending shares.
        { ownerId: { not: user.id } },
        { invitations: { some: {} } },
        inCollection({ ...own, ...sharedCollection }),
      ],
    });
  } else if (!highlights && input.scope !== "all") {
    where.push({
      archivedAt: input.scope === "archive" ? { not: null } : null,
    });
  }
  if (input.tag)
    where.push({ tags: { some: { tag: { id: input.tag, ...own } } } });
  if (input.collection)
    where.push(inCollection({ ...visible, id: input.collection }));
  for (const term of input.search?.match(/\S+/g)?.slice(0, 12) ?? []) {
    const match = {
      contains: term.replace(/[\\%_]/g, "\\$&"),
      mode: "insensitive" as const,
    };
    where.push({
      OR: [
        { title: match },
        { description: match },
        { url: match },
        { author: match },
        { tags: { some: { tag: { name: match, ...own } } } },
        inCollection({ ...visible, name: match }),
        { comments: { some: { OR: [{ text: match }, { quote: match }] } } },
      ],
    });
  }
  return { AND: where };
}

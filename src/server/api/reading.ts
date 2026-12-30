import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
type Viewer = Session["user"];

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
        comments: { where: { text: { not: "" } } },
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
      select: { tag: { select: { id: true, name: true } } },
    },
    collections: {
      where: { collection: { OR: [{ ownerId: user.id }, invited(user)] } },
      select: {
        collection: {
          select: {
            id: true,
            name: true,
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
  author: { select: { id: true, name: true, image: true } },
} satisfies Prisma.CommentSelect;

export const browseInput = z.object({
  search: z.string().trim().max(250).optional(),
  collection: z.string().optional(),
  tag: z.string().optional(),
  scope: z.enum(["saved", "archive", "shared", "all"]).default("saved"),
  sort: z.enum(["newest", "oldest", "title", "discussion"]).default("newest"),
  cursor: z.string().nullish(),
});
export type Browse = z.infer<typeof browseInput>;

export function linkFilter(
  input: Browse,
  user: Viewer,
  highlights = false,
): Prisma.LinkWhereInput {
  // Sharing and joining a collection do not opt the invitee into the owner's archive.
  const own = { ownerId: user.id };
  const where: Prisma.LinkWhereInput[] = [
    highlights || input.scope === "shared" || input.scope === "all"
      ? accessible(user)
      : own,
  ];
  if (input.scope === "shared") {
    where.push({
      OR: [
        // A guest has already passed accessible() above, regardless of how
        // they joined. Owners also see their pending shares here.
        { ownerId: { not: user.id } },
        { invitations: { some: {} } },
        {
          collections: {
            some: {
              collection: {
                ...own,
                OR: [
                  { visibility: "SHARED" },
                  { invitations: { some: { acceptedAt: { not: null } } } },
                ],
              },
            },
          },
        },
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
    where.push({
      collections: {
        some: {
          collection: { id: input.collection, OR: [own, invited(user)] },
        },
      },
    });
  for (const term of input.search?.split(/\s+/).filter(Boolean).slice(0, 12) ??
    []) {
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
        {
          collections: {
            some: { collection: { name: match, OR: [own, invited(user)] } },
          },
        },
        { comments: { some: { OR: [{ text: match }, { quote: match }] } } },
      ],
    });
  }
  return { AND: where };
}

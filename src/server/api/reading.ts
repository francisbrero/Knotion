import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
type Viewer = Session["user"];

const joined = { acceptedAt: { not: null } };
const idAndName = { id: true, name: true } as const;

function accepted(user: Viewer) {
  // A missing email must never turn into an unfiltered Prisma query.
  return {
    ...joined,
    inviteeEmail: user.email?.length ? user.email : { in: [] },
  };
}

function invited(user: Viewer, write = false): Prisma.CollectionWhereInput {
  const role = write ? { role: { in: ["COMMENT", "EDIT"] } } : {};
  return { invitations: { some: { ...accepted(user), ...role } } };
}

export function accessible(user: Viewer, write = false): Prisma.LinkWhereInput {
  return {
    OR: [
      { ownerId: user.id },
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
    createdAt: true,
    archivedAt: true,
    _count: { select: { comments: { where: { text: { not: "" } } } } },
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
            _count: { select: { invitations: { where: joined } } },
            invitations: {
              where: accepted(user),
              select: { role: true },
            },
          },
        },
      },
    },
  } satisfies Prisma.LinkSelect;
}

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
    where.push(
      inCollection({
        OR: [
          { ...own, visibility: "SHARED" },
          { ...own, invitations: { some: joined } },
          invited(user),
        ],
      }),
    );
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

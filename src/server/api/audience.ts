import type { Prisma } from "@prisma/client";

// Resolve the audience on the server. Never serialize this selection to a client.
const joined = {
  where: { acceptedAt: { not: null } },
  select: { inviteeEmail: true },
} as const;
type Invitations = { invitations: { inviteeEmail: string }[] };
export const audienceSelect = {
  ownerId: true,
  invitations: joined,
  collections: {
    select: { collection: { select: { invitations: joined } } },
  },
} satisfies Prisma.LinkSelect;

export async function readerIds(
  tx: Prisma.TransactionClient,
  emails: string[],
) {
  if (!emails.length) return [];
  const users = await tx.user.findMany({
    where: { email: { in: [...new Set(emails)], mode: "insensitive" } },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

export async function collectionReaders(
  tx: Prisma.TransactionClient,
  collection: Prisma.CollectionWhereInput,
) {
  const invitations = await tx.invitation.findMany({
    where: { acceptedAt: { not: null }, collection },
    select: joined.select,
  });
  return readerIds(
    tx,
    invitations.map((i) => i.inviteeEmail),
  );
}

export async function audienceIds(
  tx: Prisma.TransactionClient,
  article: Invitations & {
    ownerId: string;
    collections: { collection: Invitations }[];
  },
) {
  const invitations = [
    ...article.invitations,
    ...article.collections.flatMap(({ collection }) => collection.invitations),
  ];
  const readers = await readerIds(
    tx,
    invitations.map((i) => i.inviteeEmail),
  );
  return [...new Set([article.ownerId, ...readers])];
}

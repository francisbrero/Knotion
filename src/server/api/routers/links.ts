import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  protectedById,
  createTRPCRouter,
  fail,
  idInput,
  protectedProcedure,
} from "../trpc";
import {
  accessible,
  discussionNotices,
  browseInput,
  highlightFilter,
  linkFilter,
  linkSelect,
  pagination,
  sharedCollection,
  type Viewer,
} from "../reading";
import { audienceLabel, canComment, isShared } from "~/lib/article";
import { fingerprint, pageKey } from "~/lib/page";
import { metadataFor } from "~/server/metadata";
import { notifyUsers } from "~/server/events";
import { audienceIds, audienceSelect, collectionReaders } from "../audience";

const webUrl = z
  .string()
  .trim()
  .url()
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  }, "Use a web link without login credentials.");
const fields = z.object({
  url: webUrl,
  title: z.string().trim().optional(),
  description: z.string().trim().optional(),
  tags: z.string().trim().max(120).array().optional(),
  collectionIds: z.string().array().optional(),
  // Also accept the single collection sent by earlier clippers.
  collectionId: z.string().nullable().optional(),
});
// The clipper saves a page under any address it has (see forPage), and only
// into a collection that is still private if the draft was written for that.
const newLink = fields.extend({
  variants: z.boolean().optional(),
  privateOnly: z.boolean().optional(),
});
type Changes = z.infer<typeof newLink>;

// Browsers add a slash on a site's root even if the pasted address had none.
// Paths, query strings and fragments remain distinct.
function samePage(value: string) {
  const url = new URL(value);
  const forms = new Set([value, url.href]);
  if (url.href === url.origin + "/") forms.add(url.origin);
  return { in: [...forms] };
}

async function pages(
  db: Prisma.TransactionClient,
  where: Prisma.LinkWhereInput,
) {
  const links = await db.link.findMany({
    where,
    select: { id: true, url: true },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });
  // One unreadable address must not hide every other page.
  return links.filter((link) => URL.canParse(link.url));
}

// Every link to the same page: the exact address first, then the newest.
async function variantIds(
  db: Prisma.TransactionClient,
  where: Prisma.LinkWhereInput,
  url: string,
) {
  const key = pageKey(url);
  const exact = samePage(url).in;
  const rank = (link: { url: string }) => (exact.includes(link.url) ? 0 : 1);
  return (await pages(db, where))
    .filter((link) => pageKey(link.url) === key)
    .sort((a, b) => rank(a) - rank(b))
    .map((link) => link.id);
}

async function ownLink(
  db: Prisma.TransactionClient,
  ownerId: string,
  { url, variants }: Changes,
) {
  if (!variants)
    return db.link.findFirst({ where: { ownerId, url: samePage(url) } });
  const [id] = await variantIds(db, { ownerId }, url);
  return id ? db.link.findUnique({ where: { id, ownerId } }) : null;
}

// Comments on these links that unread Inbox messages point at.
async function unreadTargets(
  db: Prisma.TransactionClient,
  user: Viewer,
  linkIds: string[],
) {
  const notices = await db.notification.findMany({
    where: {
      userId: user.id,
      isRead: false,
      type: { in: discussionNotices },
    },
    select: { entityId: true, type: true },
  });
  if (!notices.length) return [];
  const comments = await db.comment.findMany({
    where: {
      id: { in: notices.map((n) => n.entityId) },
      linkId: { in: linkIds },
    },
    select: { id: true, linkId: true, text: true },
  });
  // A passage without a note, or an older comment someone pointed out, has a
  // message to clear but isn't an unread comment.
  const fresh = new Set(
    notices
      .filter((n) => n.type !== "DISCUSSION_SHARED")
      .map((n) => n.entityId),
  );
  return comments.map((c) => ({ ...c, counts: !!c.text && fresh.has(c.id) }));
}

async function organize(
  tx: Prisma.TransactionClient,
  linkId: string,
  ownerId: string,
  input: Partial<Changes>,
) {
  const ids =
    input.collectionIds ??
    (input.collectionId === undefined
      ? undefined
      : input.collectionId
        ? [input.collectionId]
        : []);
  if (ids) {
    const collectionIds = [...new Set(ids)];
    const count = await tx.collection.count({
      where: {
        ownerId,
        id: { in: collectionIds },
        ...(input.privateOnly && { NOT: sharedCollection }),
      },
    });
    if (count !== collectionIds.length)
      fail("NOT_FOUND", "A collection is no longer available.");
    await tx.linkCollection.deleteMany({
      where: {
        linkId,
        link: { ownerId },
        collectionId: { notIn: collectionIds },
      },
    });
    if (count)
      await tx.linkCollection.createMany({
        data: collectionIds.map((collectionId) => ({ linkId, collectionId })),
        skipDuplicates: true,
      });
  }
  if (input.tags) {
    const names = [...new Set(input.tags.filter(Boolean))];
    await tx.linkTag.deleteMany({
      where: { linkId, link: { ownerId }, tag: { name: { notIn: names } } },
    });
    if (names.length) {
      await tx.tag.createMany({
        data: names.map((name) => ({ name, ownerId })),
        skipDuplicates: true,
      });
      const tags = await tx.tag.findMany({
        where: { ownerId, name: { in: names } },
        select: { id: true },
      });
      await tx.linkTag.createMany({
        data: tags.map((tag) => ({ linkId, tagId: tag.id })),
        skipDuplicates: true,
      });
    }
  }
}

const articleById = protectedById.use(async ({ ctx, input, next }) => {
  const { user } = ctx;
  const article = await ctx.db.link.findFirst({
    where: { id: input.id, ...accessible(user) },
    select: linkSelect(user),
  });
  return next({ ctx: { article } });
});

const addLink = (reuse: boolean) =>
  protectedProcedure.input(newLink).mutation(async ({ ctx, input }) => {
    const ownerId = ctx.user.id;
    const find = async (db: Prisma.TransactionClient) => {
      const existing = await ownLink(db, ownerId, input);
      if (existing && !reuse)
        fail(
          "CONFLICT",
          existing.archivedAt
            ? "This link is in your archive. Restore it from Library."
            : "You’ve already saved this link.",
        );
      return existing;
    };
    const existing = await find(ctx.db);
    if (existing) return existing;
    const meta = await metadataFor(input.url);
    const { saved, readers } = await ctx.db.$transaction(async (tx) => {
      // The same page sent twice waits here, then finds the first save.
      const lock = ownerId + " " + pageKey(input.url);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
      const existing = await find(tx);
      if (existing) return { saved: existing, readers: [] };
      const link = await tx.link.create({
        data: {
          url: input.url,
          ownerId,
          ...meta,
          title: input.title?.length
            ? input.title
            : (meta.title ?? new URL(input.url).hostname),
          description: input.description?.length
            ? input.description
            : meta.description,
        },
      });
      await organize(tx, link.id, ownerId, input);
      const readers =
        input.collectionIds?.length || input.collectionId
          ? await collectionReaders(tx, {
              ownerId,
              links: { some: { linkId: link.id } },
            })
          : [];
      return { saved: link, readers };
    });
    await notifyUsers(readers, "collection-updated");
    return saved;
  });

export const linksRouter = createTRPCRouter({
  // The clipper must distinguish a personal save from each shared discussion
  // of the same URL. Never silently pick another reader's copy as a write target.
  // "variants" also matches addresses that differ only by tracking parameters
  // or a section anchor. The exact address comes first. "linkId" narrows the
  // search to one link the clipper already knows.
  forPage: protectedProcedure
    .input(
      z.object({
        url: webUrl,
        highlights: z.boolean().optional(),
        variants: z.boolean().optional(),
        linkId: z.string().min(1).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { user } = ctx;
      const ids = input.variants
        ? await variantIds(
            ctx.db,
            { id: input.linkId, ...accessible(user) },
            input.url,
          )
        : undefined;
      if (ids && !ids.length) return [];
      const find = ctx.db.link.findMany({
        where: {
          ...(ids ? { id: { in: ids } } : { url: samePage(input.url) }),
          ...accessible(user),
        },
        select: {
          ...linkSelect(user),
          tags: false,
          comments: input.highlights
            ? {
                where: highlightFilter,
                select: {
                  id: true,
                  quote: true,
                  text: true,
                  rangeSelector: true,
                  rangeStart: true,
                  rangeEnd: true,
                  author: { select: { name: true } },
                },
              }
            : false,
        },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      });
      const [items, targets] = await Promise.all([
        find,
        ids ? unreadTargets(ctx.db, user, ids) : [],
      ]);
      if (ids) items.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      return items.map((item) => ({
        id: item.id,
        unread: targets
          .filter((c) => c.linkId === item.id)
          .map(({ id, counts }) => ({ id, counts })),
        owned: item.ownerId === user.id,
        owner: item.owner.name,
        archived: !!item.archivedAt,
        commentCount: item._count.comments,
        shared: isShared(item),
        audience: audienceLabel(item),
        canComment: canComment(item, user.id),
        highlights: input.highlights ? item.comments : undefined,
      }));
    }),
  // The extension compares pages with this list in the browser, so it never
  // has to send the address of a page the reader can't already open here.
  fingerprints: protectedProcedure.query(async ({ ctx }) => {
    const links = await pages(ctx.db, accessible(ctx.user));
    const keys = await Promise.all(links.map((link) => fingerprint(link.url)));
    return { reader: ctx.user.id, pages: [...new Set(keys)] };
  }),
  getByUrl: protectedProcedure
    .input(z.object({ url: webUrl, optional: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const link = await ctx.db.link.findFirst({
        where: { url: samePage(input.url), ownerId: ctx.user.id },
        select: linkSelect(ctx.user),
      });
      if (!link && !input.optional) fail("NOT_FOUND", "Link not found");
      return link;
    }),
  save: addLink(true),
  create: addLink(false),
  getAll: protectedProcedure.query(({ ctx }) =>
    ctx.db.link.findMany({
      where: { ownerId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      include: { tags: { include: { tag: true } } },
    }),
  ),
  library: protectedProcedure
    .input(browseInput)
    .query(async ({ ctx, input }) => {
      const { user } = ctx;
      const where = linkFilter(input, user);
      const sort: Prisma.LinkOrderByWithRelationInput =
        input.sort === "title"
          ? { title: "asc" }
          : input.sort === "discussion"
            ? { comments: { _count: "desc" } }
            : { createdAt: input.sort === "oldest" ? "asc" : "desc" };
      const { args, page } = pagination(input, 30);
      const [rows, total] = await Promise.all([
        ctx.db.link.findMany({
          where,
          select: linkSelect(user),
          orderBy: [sort, { id: "asc" }],
          ...args,
        }),
        ctx.db.link.count({ where }),
      ]);
      return { ...page(rows), total };
    }),
  // A copied URL can be opened before accepting an invitation.
  open: articleById.query(({ ctx }) => ctx.article),
  getById: articleById.query(({ ctx }) => {
    if (!ctx.article)
      fail(
        "NOT_FOUND",
        "This link is unavailable or hasn’t been shared with you.",
      );
    return ctx.article;
  }),
  update: protectedProcedure
    .input(fields.partial().merge(idInput))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.user.id;
      const where = { id: input.id, ownerId };
      const old = await ctx.db.link.findUnique({
        where,
        select: { url: true, ...audienceSelect },
      });
      if (!old) fail("NOT_FOUND", "Link not found");
      const moved = !!input.url && input.url !== old.url;
      if (
        moved &&
        input.url &&
        (await ctx.db.link.findFirst({
          where: { ownerId, url: samePage(input.url), id: { not: input.id } },
          select: { id: true },
        }))
      ) {
        fail("CONFLICT", "You’ve already saved that link.");
      }
      const meta =
        moved && input.url ? await metadataFor(input.url) : undefined;
      const { link, readers } = await ctx.db.$transaction(async (tx) => {
        const link = await tx.link.update({
          where,
          data: {
            url: input.url,
            title:
              input.title === undefined
                ? undefined
                : input.title || (meta?.title ?? null),
            description: input.description,
            ...(moved && {
              author: meta?.author ?? null,
              imageUrl: meta?.imageUrl ?? null,
            }),
          },
        });
        await organize(tx, link.id, ownerId, input);
        const current = await tx.link.findUniqueOrThrow({
          where,
          select: audienceSelect,
        });
        // Readers who just lost their last grant must also refresh.
        const readers = await audienceIds(tx, {
          ...current,
          collections: [...old.collections, ...current.collections],
        });
        return { link, readers };
      });
      await notifyUsers(
        readers.filter((id) => id !== ownerId),
        "collection-updated",
      );
      return link;
    }),
  archive: protectedProcedure
    .input(idInput.extend({ archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db.link.updateManyAndReturn({
        where: { id: input.id, ownerId: ctx.user.id },
        data: { archivedAt: input.archived ? new Date() : null },
        select: { id: true, archivedAt: true },
      });
      if (!updated) fail("NOT_FOUND", "Link not found.");
      return updated;
    }),
  delete: protectedById.mutation(async ({ ctx, input }) => {
    const where = { id: input.id, ownerId: ctx.user.id };
    const readers = await ctx.db.$transaction(async (tx) => {
      const article = await tx.link.findUnique({
        where,
        select: {
          ...audienceSelect,
          invitations: { select: { inviteeEmail: true } },
        },
      });
      if (!article) fail("NOT_FOUND", "Link not found.");
      const readers = await audienceIds(tx, article);
      await tx.link.delete({ where });
      return readers;
    });
    await notifyUsers(
      readers.filter((id) => id !== where.ownerId),
      "collection-updated",
    );
    return { success: true };
  }),
});

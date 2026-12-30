import type { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
  accessible,
  browseInput,
  highlightFilter,
  linkFilter,
  linkSelect,
} from "../reading";
import { audienceLabel, canComment, isShared } from "~/lib/article";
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
type Changes = z.infer<typeof fields>;

// Browsers add a slash on a site's root even if the pasted address had none.
// Paths, query strings and fragments remain distinct.
function samePage(value: string) {
  const url = new URL(value);
  const forms = new Set([value, url.href]);
  if (url.href === url.origin + "/") forms.add(url.origin);
  return { in: [...forms] };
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
      where: { ownerId, id: { in: collectionIds } },
    });
    if (count !== collectionIds.length)
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "A collection is no longer available.",
      });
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

const articleById = protectedProcedure
  .input(z.object({ id: z.string().min(1) }))
  .use(async ({ ctx, input, next }) => {
    const user = ctx.session.user;
    const article = await ctx.db.link.findFirst({
      where: { id: input.id, ...accessible(user) },
      select: linkSelect(user),
    });
    return next({ ctx: { article } });
  });

const addLink = (reuse: boolean) =>
  protectedProcedure.input(fields).mutation(async ({ ctx, input }) => {
    const ownerId = ctx.session.user.id;
    const existing = await ctx.db.link.findFirst({
      where: { ownerId, url: samePage(input.url) },
    });
    if (existing) {
      if (reuse) return existing;
      throw new TRPCError({
        code: "CONFLICT",
        message: existing.archivedAt
          ? "This link is in your archive. Restore it from Library."
          : "You’ve already saved this link.",
      });
    }
    const meta = await metadataFor(input.url);
    const { saved, readers } = await ctx.db.$transaction(async (tx) => {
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
  forPage: protectedProcedure
    .input(z.object({ url: webUrl, highlights: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const items = await ctx.db.link.findMany({
        where: { url: samePage(input.url), ...accessible(user) },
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
      return items.map((item) => ({
        id: item.id,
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
  getByUrl: protectedProcedure
    .input(z.object({ url: webUrl, optional: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      const link = await ctx.db.link.findFirst({
        where: { url: samePage(input.url), ownerId: ctx.session.user.id },
        select: linkSelect(ctx.session.user),
      });
      if (!link && !input.optional)
        throw new TRPCError({ code: "NOT_FOUND", message: "Link not found" });
      return link;
    }),
  save: addLink(true),
  create: addLink(false),
  getAll: protectedProcedure.query(({ ctx }) =>
    ctx.db.link.findMany({
      where: { ownerId: ctx.session.user.id },
      orderBy: { createdAt: "desc" },
      include: { tags: { include: { tag: true } } },
    }),
  ),
  library: protectedProcedure
    .input(browseInput)
    .query(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const where = linkFilter(input, user);
      const sort: Prisma.LinkOrderByWithRelationInput =
        input.sort === "title"
          ? { title: "asc" }
          : input.sort === "discussion"
            ? { comments: { _count: "desc" } }
            : { createdAt: input.sort === "oldest" ? "asc" : "desc" };
      const [items, total] = await Promise.all([
        ctx.db.link.findMany({
          where,
          select: linkSelect(user),
          orderBy: [sort, { id: "asc" }],
          take: 31,
          cursor: input.cursor ? { id: input.cursor } : undefined,
        }),
        ctx.db.link.count({ where }),
      ]);
      return {
        nextCursor: items.length > 30 ? items.pop()?.id : undefined,
        items,
        total,
      };
    }),
  // A copied URL can be opened before accepting an invitation.
  open: articleById.query(({ ctx }) => ctx.article),
  getById: articleById.query(({ ctx }) => {
    if (!ctx.article)
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "This link is unavailable or hasn’t been shared with you.",
      });
    return ctx.article;
  }),
  update: protectedProcedure
    .input(fields.partial().extend({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.session.user.id;
      const where = { id: input.id, ownerId };
      const old = await ctx.db.link.findUnique({
        where,
        select: { url: true, ...audienceSelect },
      });
      if (!old)
        throw new TRPCError({ code: "NOT_FOUND", message: "Link not found" });
      const moved = !!input.url && input.url !== old.url;
      if (
        moved &&
        input.url &&
        (await ctx.db.link.findFirst({
          where: { ownerId, url: samePage(input.url), id: { not: input.id } },
          select: { id: true },
        }))
      ) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "You’ve already saved that link.",
        });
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
    .input(z.object({ id: z.string(), archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const [updated] = await ctx.db.link.updateManyAndReturn({
        where: { id: input.id, ownerId: ctx.session.user.id },
        data: { archivedAt: input.archived ? new Date() : null },
        select: { id: true, archivedAt: true },
      });
      if (!updated)
        throw new TRPCError({ code: "NOT_FOUND", message: "Link not found." });
      return updated;
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const where = { id: input.id, ownerId: ctx.session.user.id };
      const readers = await ctx.db.$transaction(async (tx) => {
        const article = await tx.link.findUnique({
          where,
          select: {
            ...audienceSelect,
            invitations: { select: { inviteeEmail: true } },
          },
        });
        if (!article)
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Link not found.",
          });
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

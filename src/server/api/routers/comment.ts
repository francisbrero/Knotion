import { z } from "zod";
import { TRPCError } from "@trpc/server";
import type { Prisma } from "@prisma/client";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
  accessible,
  browseInput,
  commentSelect,
  linkFilter,
  linkSelect,
} from "../reading";
import { notifyLink, notifyUser } from "~/server/events";

const missing = () =>
  new TRPCError({
    code: "NOT_FOUND",
    message: "This discussion is no longer available.",
  });

const passageSelect = {
  ...commentSelect,
  rangeSelector: true,
  rangeStart: true,
  rangeEnd: true,
} satisfies Prisma.CommentSelect;

export const commentRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z
        .object({
          linkId: z.string().min(1),
          text: z.string().trim().max(10000),
          quote: z.string().trim().min(1).max(20000).optional(),
          rangeStart: z.number().int().nonnegative().optional(),
          rangeEnd: z.number().int().nonnegative().optional(),
          rangeSelector: z.string().max(40000).optional(),
          parentId: z.string().min(1).optional(),
        })
        .refine(
          (v) => v.text.length > 0 || (!v.parentId && v.quote),
          "Enter a note or select a passage.",
        ),
    )
    .mutation(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const { linkId, parentId, text } = input;
      const { comment, recipient } = await ctx.db.$transaction(async (tx) => {
        const link = await tx.link.findFirst({
          where: { id: linkId, ...accessible(user, true) },
          select: { ownerId: true },
        });
        if (!link) throw missing();
        const parent = parentId
          ? await tx.comment.findFirst({
              where: { id: parentId, linkId, link: accessible(user, true) },
              select: { authorId: true },
            })
          : null;
        if (parentId && !parent) throw missing();
        const comment = await tx.comment.create({
          data: {
            authorId: user.id,
            linkId,
            text,
            parentId,
            ...(!parentId && {
              quote: input.quote,
              rangeStart: input.rangeStart,
              rangeEnd: input.rangeEnd,
              rangeSelector: input.rangeSelector?.length
                ? input.rangeSelector
                : null,
            }),
          },
          select: commentSelect,
        });
        const recipient = parent?.authorId ?? link.ownerId;
        if (recipient !== user.id)
          await tx.notification.create({
            data: {
              userId: recipient,
              entityId: comment.id,
              type: parentId ? "COMMENT_REPLY" : "NEW_COMMENT",
            },
          });
        return { comment, recipient };
      });
      await Promise.all([
        notifyLink(linkId),
        recipient !== user.id && notifyUser(recipient, "new-notification"),
      ]);
      return comment;
    }),

  getByLinkId: protectedProcedure
    .input(z.object({ linkId: z.string() }))
    .query(async ({ ctx, input }) => {
      const link = await ctx.db.link.findFirst({
        where: { id: input.linkId, ...accessible(ctx.session.user) },
        select: {
          comments: {
            select: {
              ...passageSelect,
              authorId: true,
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
      });
      if (!link) throw missing();
      return link.comments;
    }),

  highlights: protectedProcedure
    .input(browseInput)
    .query(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const where: Prisma.CommentWhereInput = {
        link: linkFilter(input, user, true),
        parentId: null,
        OR: [{ quote: { not: null } }, { rangeSelector: { not: "" } }],
      };
      const order: Prisma.CommentOrderByWithRelationInput =
        input.sort === "title"
          ? { link: { title: "asc" } }
          : input.sort === "discussion"
            ? { replies: { _count: "desc" } }
            : { createdAt: input.sort === "oldest" ? "asc" : "desc" };
      const [items, total] = await Promise.all([
        ctx.db.comment.findMany({
          where,
          orderBy: [order, { id: "asc" }],
          take: 16,
          cursor: input.cursor ? { id: input.cursor } : undefined,
          select: { ...passageSelect, link: { select: linkSelect(user) } },
        }),
        ctx.db.comment.count({ where }),
      ]);
      const nextCursor = items.length > 15 ? items.pop()?.id : undefined;
      // One bounded set of links, no per-passage requests. Include replies to replies.
      const replies = items.length
        ? await ctx.db.comment.findMany({
            where: {
              linkId: { in: items.map((x) => x.linkId) },
              link: accessible(user),
              parentId: { not: null },
            },
            select: commentSelect,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          })
        : [];
      return { items, replies, total, nextCursor };
    }),
});

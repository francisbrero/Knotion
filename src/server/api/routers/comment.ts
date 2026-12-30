import { z } from "zod";
import { TRPCError } from "@trpc/server";
import type { Prisma } from "@prisma/client";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
  accessible,
  browseInput,
  commentSelect,
  highlightFilter,
  linkFilter,
  linkSelect,
} from "../reading";
import { notifyUsers } from "~/server/events";
import { audienceIds, audienceSelect } from "../audience";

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
          privateOnly: z.boolean().optional(),
        })
        .refine(
          (v) => v.text.length > 0 || (!v.parentId && v.quote),
          "Enter a note or select a passage.",
        ),
    )
    .mutation(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const { linkId, parentId, text } = input;
      const { comment, readers } = await ctx.db.$transaction(async (tx) => {
        const link = await tx.link.findFirst({
          where: {
            id: linkId,
            ...accessible(user, true),
            // A private editor may have been open in another tab when
            // sharing changed. Never silently publish that draft.
            ...(input.privateOnly && {
              ownerId: user.id,
              invitations: { none: {} },
              collections: {
                none: {
                  collection: {
                    OR: [
                      { visibility: "SHARED" },
                      { invitations: { some: {} } },
                    ],
                  },
                },
              },
            }),
          },
          select: audienceSelect,
        });
        if (!link) {
          if (input.privateOnly)
            throw new TRPCError({
              code: "CONFLICT",
              message:
                "Access changed. Check who can see this article before saving.",
            });
          throw missing();
        }
        const parent = parentId
          ? await tx.comment.findFirst({
              where: { id: parentId, linkId, link: accessible(user, true) },
              select: { id: true },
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
        // An author may have left the discussion. Resolve today's readers
        // from accepted grants, never from the authors of older comments.
        const readers = await audienceIds(tx, link);
        const recipients = readers.filter((id) => id !== user.id);
        if (recipients.length)
          await tx.notification.createMany({
            data: recipients.map((userId) => ({
              userId,
              entityId: comment.id,
              type: parentId ? "COMMENT_REPLY" : "NEW_COMMENT",
            })),
          });
        return { comment, readers };
      });
      // Include the author's other tabs (and highlights made in the clipper).
      await notifyUsers(readers, "new-notification");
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
        ...highlightFilter,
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

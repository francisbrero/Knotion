import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { createTRPCRouter, fail, protectedProcedure } from "../trpc";
import {
  accessible,
  browseInput,
  commentSelect,
  highlightFilter,
  linkFilter,
  linkSelect,
  pagination,
} from "../reading";
import { notifyUsers } from "~/server/events";
import { audienceIds, audienceSelect } from "../audience";

function missing(): never {
  fail("NOT_FOUND", "This discussion is no longer available.");
}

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
      const { user } = ctx;
      const { linkId, parentId, text, privateOnly, ...passage } = input;
      const { comment, readers } = await ctx.db.$transaction(async (tx) => {
        const link = await tx.link.findFirst({
          where: {
            id: linkId,
            ...accessible(user, true),
            // A private editor may have been open in another tab when
            // sharing changed. Never silently publish that draft.
            ...(privateOnly && {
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
          if (privateOnly)
            fail(
              "CONFLICT",
              "Access changed. Check who can see this article before saving.",
            );
          missing();
        }
        const parent = parentId
          ? await tx.comment.findFirst({
              where: { id: parentId, linkId, link: accessible(user, true) },
              select: { id: true },
            })
          : null;
        if (parentId && !parent) missing();
        const comment = await tx.comment.create({
          data: {
            authorId: user.id,
            linkId,
            text,
            parentId,
            ...(!parentId && {
              ...passage,
              rangeSelector: passage.rangeSelector?.length
                ? passage.rangeSelector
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
        where: { id: input.linkId, ...accessible(ctx.user) },
        select: {
          comments: {
            select: { ...passageSelect, authorId: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          },
        },
      });
      if (!link) missing();
      return link.comments;
    }),

  highlights: protectedProcedure
    .input(browseInput)
    .query(async ({ ctx, input }) => {
      const { user } = ctx;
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
      const { args, page } = pagination(input, 15);
      const [rows, total] = await Promise.all([
        ctx.db.comment.findMany({
          where,
          orderBy: [order, { id: "asc" }],
          ...args,
          select: { ...passageSelect, link: { select: linkSelect(user) } },
        }),
        ctx.db.comment.count({ where }),
      ]);
      const { items, nextCursor } = page(rows);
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

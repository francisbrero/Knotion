import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
import {
  protectedById,
  createTRPCRouter,
  fail,
  idInput,
  protectedProcedure,
} from "../trpc";
import { accessible, pagination } from "../reading";
import { notifyUser } from "~/server/events";

const noticeSelect = {
  id: true,
  entityId: true,
  type: true,
  createdAt: true,
  isRead: true,
} as const;

const messageSelect = {
  ...noticeSelect,
  sender: { select: { name: true, image: true } },
} as const;

const preview = {
  id: true,
  text: true,
  quote: true,
  author: { select: { name: true, image: true } },
  link: { select: { id: true, title: true, url: true } },
} as const;

type Notice = Prisma.NotificationGetPayload<{ select: typeof messageSelect }>;

// A notification is a pointer, never a grant. Resolve both kinds of pointer
// under current access rules on every read, including old Inbox deep links.
async function withPreviews(
  db: Prisma.TransactionClient,
  user: Session["user"],
  notices: Notice[],
) {
  const articles: string[] = [];
  const comments: string[] = [];
  for (const notice of notices) {
    (notice.type === "ARTICLE_SHARED" ? articles : comments).push(
      notice.entityId,
    );
  }
  const [links, notes] = await Promise.all([
    articles.length
      ? db.link.findMany({
          where: { id: { in: articles }, ...accessible(user) },
          select: { ...preview.link.select, description: true },
        })
      : [],
    comments.length
      ? db.comment.findMany({
          where: { id: { in: comments }, link: accessible(user) },
          select: preview,
        })
      : [],
  ]);
  const byLink = new Map(links.map((link) => [link.id, link]));
  const byNote = new Map(notes.map((note) => [note.id, note]));
  return notices.map((notice) => {
    const whole = notice.type === "ARTICLE_SHARED";
    const article = whole ? (byLink.get(notice.entityId) ?? null) : null;
    const comment = whole ? null : (byNote.get(notice.entityId) ?? null);
    return {
      ...notice,
      article,
      comment,
      sender: article || comment ? notice.sender : null,
    };
  });
}

export const notificationsRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(20),
        cursor: z.string().nullish(),
        onlyUnread: z.boolean().default(false),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { user } = ctx;
      const { args, page } = pagination(input, input.limit);
      const rows = await ctx.db.notification.findMany({
        where: {
          userId: user.id,
          ...(input.onlyUnread && { isRead: false }),
        },
        ...args,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: messageSelect,
      });
      const { items: notifications, nextCursor } = page(rows);
      return {
        nextCursor,
        notifications: await withPreviews(ctx.db, user, notifications),
      };
    }),

  get: protectedById.query(async ({ ctx, input }) => {
    const { user } = ctx;
    const notice = await ctx.db.notification.findFirst({
      where: { id: input.id, userId: user.id },
      select: messageSelect,
    });
    if (!notice) fail("NOT_FOUND", "Message not found.");
    const [message] = await withPreviews(ctx.db, user, [notice]);
    return message!;
  }),

  count: protectedProcedure.query(async ({ ctx }) => ({
    count: await ctx.db.notification.count({
      where: { userId: ctx.user.id, isRead: false },
    }),
  })),

  markAsRead: protectedProcedure
    .input(idInput.extend({ isRead: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.user.id;
      const [updated] = await ctx.db.notification.updateManyAndReturn({
        where: { id: input.id, userId },
        data: { isRead: input.isRead },
        select: noticeSelect,
      });
      if (!updated) fail("NOT_FOUND", "Message not found.");
      await notifyUser(userId, "notification-updated");
      return updated;
    }),

  // The extension knows which comments a reader has opened, not which Inbox
  // messages point at them.
  markDiscussionRead: protectedProcedure
    .input(z.object({ commentIds: z.string().array().min(1).max(500) }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.user.id;
      const { count } = await ctx.db.notification.updateMany({
        where: {
          userId,
          isRead: false,
          type: { in: ["NEW_COMMENT", "COMMENT_REPLY", "DISCUSSION_SHARED"] },
          entityId: { in: input.commentIds },
        },
        data: { isRead: true },
      });
      if (count) await notifyUser(userId, "notification-updated");
      return { count };
    }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.user.id;
    const changed = await ctx.db.notification.updateManyAndReturn({
      where: { userId, isRead: false },
      data: { isRead: true },
      select: { id: true },
    });
    await notifyUser(userId, "all-notifications-read");
    return { success: true, ids: changed.map((n) => n.id) };
  }),

  restoreUnread: protectedProcedure
    .input(z.object({ ids: z.string().array() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.user.id;
      await ctx.db.notification.updateMany({
        where: { id: { in: input.ids }, userId },
        data: { isRead: false },
      });
      await notifyUser(userId, "notification-updated");
    }),
});

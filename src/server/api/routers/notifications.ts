import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { accessible } from "../reading";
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
      const user = ctx.session.user;
      const notifications = await ctx.db.notification.findMany({
        where: {
          userId: user.id,
          ...(input.onlyUnread && { isRead: false }),
        },
        take: input.limit + 1,
        cursor: input.cursor ? { id: input.cursor } : undefined,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: messageSelect,
      });
      const nextCursor =
        notifications.length > input.limit
          ? notifications.pop()?.id
          : undefined;
      return {
        nextCursor,
        notifications: await withPreviews(ctx.db, user, notifications),
      };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = ctx.session.user;
      const notice = await ctx.db.notification.findFirst({
        where: { id: input.id, userId: user.id },
        select: messageSelect,
      });
      if (!notice)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Message not found.",
        });
      const [message] = await withPreviews(ctx.db, user, [notice]);
      return message!;
    }),

  count: protectedProcedure.query(async ({ ctx }) => ({
    count: await ctx.db.notification.count({
      where: { userId: ctx.session.user.id, isRead: false },
    }),
  })),

  markAsRead: protectedProcedure
    .input(z.object({ id: z.string(), isRead: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const [updated] = await ctx.db.notification.updateManyAndReturn({
        where: { id: input.id, userId },
        data: { isRead: input.isRead },
        select: noticeSelect,
      });
      if (!updated)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Message not found.",
        });
      await notifyUser(userId, "notification-updated");
      return updated;
    }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const userId = ctx.session.user.id;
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
      const userId = ctx.session.user.id;
      await ctx.db.notification.updateMany({
        where: { id: { in: input.ids }, userId },
        data: { isRead: false },
      });
      await notifyUser(userId, "notification-updated");
    }),
});

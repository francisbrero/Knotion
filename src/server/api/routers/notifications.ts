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

const preview = {
  id: true,
  text: true,
  quote: true,
  author: { select: { name: true, image: true } },
  link: { select: { id: true, title: true, url: true } },
} as const;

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
        select: noticeSelect,
      });
      const { items: notifications, nextCursor } = page(rows);
      const comments = notifications.length
        ? await ctx.db.comment.findMany({
            where: {
              id: { in: notifications.map((n) => n.entityId) },
              link: accessible(user),
            },
            select: preview,
          })
        : [];
      const byId = new Map(comments.map((c) => [c.id, c]));
      return {
        nextCursor,
        notifications: notifications.map((n) => ({
          ...n,
          comment: byId.get(n.entityId) ?? null,
        })),
      };
    }),

  get: protectedById.query(async ({ ctx, input }) => {
    const { user } = ctx;
    const notice = await ctx.db.notification.findFirst({
      where: { id: input.id, userId: user.id },
      select: noticeSelect,
    });
    if (!notice) fail("NOT_FOUND", "Message not found.");
    const comment = await ctx.db.comment.findFirst({
      where: { id: notice.entityId, link: accessible(user) },
      select: preview,
    });
    return { ...notice, comment };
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

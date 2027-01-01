import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { z } from "zod";
import { notifyUser, notifyUsers } from "~/server/events";
import {
  deliverInvitation,
  inviteEmailEnabled,
  inviteFriend,
} from "~/server/invitations";
import { audienceIds, audienceSelect, readerIds } from "../audience";
import { accessible, readerEmail } from "../reading";
import { createTRPCRouter, fail, protectedProcedure } from "../trpc";

const id = z.object({ id: z.string().min(1) });
const role = z.enum(["COMMENT", "VIEW"]);
const email = z.string().trim().email().max(254).toLowerCase();
function unavailable(): never {
  fail("NOT_FOUND", "This invitation is no longer available.");
}
const person = {
  id: true,
  inviteeEmail: true,
  role: true,
  acceptedAt: true,
} as const;

async function participants(
  tx: Prisma.TransactionClient,
  user: Session["user"],
  linkId: string,
  focusId?: string,
) {
  const link = await tx.link.findFirst({
    where: {
      id: linkId,
      ...accessible(user, true),
      ...(focusId && { comments: { some: { id: focusId } } }),
    },
    select: audienceSelect,
  });
  if (!link) unavailable();
  const readers = await audienceIds(tx, link);
  // Guests can send to the owner and people already visible in the
  // discussion. Don't reveal silent readers or pending invitees to guests.
  return tx.user.findMany({
    where: {
      id: { in: readers, not: user.id },
      ...(user.id !== link.ownerId && {
        OR: [{ id: link.ownerId }, { comments: { some: { linkId } } }],
      }),
    },
    select: { id: true, name: true, image: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export const sharingRouter = createTRPCRouter({
  emailEnabled: protectedProcedure.query(inviteEmailEnabled),

  participants: protectedProcedure
    .input(id)
    .query(({ ctx, input }) => participants(ctx.db, ctx.user, input.id)),

  send: protectedProcedure
    .input(
      z.object({
        linkId: z.string().min(1),
        focusId: z.string().min(1).optional(),
        recipientId: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { user } = ctx;
      await ctx.db.$transaction(async (tx) => {
        const people = await participants(
          tx,
          user,
          input.linkId,
          input.focusId,
        );
        if (!people.some((p) => p.id === input.recipientId)) unavailable();
        await tx.notification.create({
          data: {
            type: input.focusId ? "DISCUSSION_SHARED" : "ARTICLE_SHARED",
            userId: input.recipientId,
            senderId: user.id,
            entityId: input.focusId ?? input.linkId,
          },
        });
      });
      await notifyUser(input.recipientId, "new-notification");
    }),

  // Only the article owner can inspect addresses and manage invitations.
  access: protectedProcedure.input(id).query(async ({ ctx, input }) => {
    const ownerId = ctx.user.id;
    const link = await ctx.db.link.findFirst({
      where: { id: input.id, ownerId },
      select: {
        invitations: { select: person, orderBy: { createdAt: "asc" } },
        collections: {
          where: { collection: { ownerId, invitations: { some: {} } } },
          select: {
            collection: {
              select: { id: true, name: true, invitations: { select: person } },
            },
          },
        },
      },
    });
    if (!link) unavailable();
    return link;
  }),

  invite: protectedProcedure
    .input(
      z.object({
        linkId: z.string().min(1),
        email,
        role,
        message: z.string().trim().max(500).optional(),
        focusId: z.string().min(1).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { user } = ctx;
      if (input.email === readerEmail(user))
        fail("BAD_REQUEST", "You already own this article.");
      const { linkId, focusId, email } = input;
      const invitation = await ctx.db.$transaction(async (tx) => {
        const link = await tx.link.findFirst({
          where: {
            id: linkId,
            ownerId: user.id,
            ...(focusId && { comments: { some: { id: focusId } } }),
          },
          select: { id: true },
        });
        if (!link) unavailable();
        // The unique pair also protects simultaneous invites from two tabs.
        const [invite] = await tx.linkInvitation.createManyAndReturn({
          select: { id: true },
          data: {
            linkId,
            inviteeEmail: email,
            role: input.role,
            focusId,
            message: input.message?.length ? input.message : null,
          },
          skipDuplicates: true,
        });
        if (!invite)
          fail(
            "CONFLICT",
            "Already invited. You can copy a link to this spot below.",
          );
        return invite;
      });
      await deliverInvitation(ctx, {
        id: invitation.id,
        email,
        owner: user,
        kind: focusId ? "discussion" : "article",
      });
    }),

  // An invitation to the app itself. Both refusals depend only on the caller
  // and the configuration, never on whether the address has an account.
  inviteFriend: protectedProcedure
    .input(z.object({ email }))
    .mutation(async ({ ctx, input }) => {
      if (input.email === readerEmail(ctx.user))
        fail("BAD_REQUEST", "That’s your own address.");
      if (!inviteEmailEnabled())
        fail("PRECONDITION_FAILED", "Email is off. Copy the link instead.");
      await inviteFriend(ctx, input.email, ctx.user);
    }),

  // This is an envelope only. The title, URL, highlights and comments aren't
  // fetched until the signed-in invitee has explicitly accepted.
  incoming: protectedProcedure.query(async ({ ctx }) => {
    const email = readerEmail(ctx.user);
    if (!email) return [];
    const pending = await ctx.db.linkInvitation.findMany({
      where: { inviteeEmail: email, acceptedAt: null },
      select: {
        id: true,
        role: true,
        message: true,
        linkId: true,
        focusId: true,
        createdAt: true,
        link: { select: { owner: { select: { name: true, image: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    return pending.map(({ link, focusId, ...invite }) => ({
      ...invite,
      owner: link.owner,
      discussion: !!focusId,
    }));
  }),

  respond: protectedProcedure
    .input(id.extend({ accept: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const { user } = ctx;
      const email = readerEmail(user);
      if (!email) unavailable();
      const where = { id: input.id, inviteeEmail: email, acceptedAt: null };
      const invite = await ctx.db.$transaction(async (tx) => {
        const row = await tx.linkInvitation.findFirst({
          where,
          select: {
            linkId: true,
            focusId: true,
            link: { select: { ownerId: true } },
          },
        });
        if (!row) unavailable();
        const result = input.accept
          ? await tx.linkInvitation.updateMany({
              where,
              data: { acceptedAt: new Date() },
            })
          : await tx.linkInvitation.deleteMany({ where });
        if (!result.count) unavailable();
        // Keep the article or discussion easy to revisit after the invitation
        // leaves the pending list. Acceptance already opens it, so it is read.
        if (input.accept) {
          await tx.notification.create({
            data: {
              type: row.focusId ? "DISCUSSION_SHARED" : "ARTICLE_SHARED",
              senderId: row.link.ownerId,
              userId: user.id,
              entityId: row.focusId ?? row.linkId,
              isRead: true,
            },
          });
        }
        return row;
      });
      await notifyUsers([user.id, invite.link.ownerId], "collection-updated");
      return input.accept
        ? { linkId: invite.linkId, focusId: invite.focusId }
        : null;
    }),

  changeRole: protectedProcedure
    .input(id.extend({ role }))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.user.id;
      const [invite] = await ctx.db.linkInvitation.updateManyAndReturn({
        where: { id: input.id, link: { ownerId } },
        data: { role: input.role },
        select: { inviteeEmail: true },
      });
      if (!invite) unavailable();
      const readers = await readerIds(ctx.db, [invite.inviteeEmail]);
      await notifyUsers([ownerId, ...readers], "collection-updated");
    }),

  revoke: protectedProcedure.input(id).mutation(async ({ ctx, input }) => {
    const ownerId = ctx.user.id;
    const where = { id: input.id, link: { ownerId } };
    const readers = await ctx.db.$transaction(async (tx) => {
      const invite = await tx.linkInvitation.findFirst({
        where,
        select: { inviteeEmail: true },
      });
      if (!invite) unavailable();
      await tx.linkInvitation.deleteMany({ where });
      return readerIds(tx, [invite.inviteeEmail]);
    });
    await notifyUsers([ownerId, ...readers], "collection-updated");
  }),
});

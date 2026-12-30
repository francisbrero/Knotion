import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { notifyUsers } from "~/server/events";
import { collectionReaders, readerIds } from "../audience";
import { readerEmail } from "../reading";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const details = z.object({
  name: z.string().trim().min(1).max(150),
  visibility: z.enum(["PRIVATE", "SHARED"]).default("PRIVATE"),
});
const id = z.object({ id: z.string() });
const membership = z.object({ linkId: z.string(), collectionId: z.string() });
const missing = () =>
  new TRPCError({ code: "NOT_FOUND", message: "Collection unavailable." });
const duplicate = () =>
  new TRPCError({
    code: "CONFLICT",
    message: "A collection already has this name.",
  });

export const collectionsRouter = createTRPCRouter({
  getAll: protectedProcedure.query(({ ctx }) =>
    ctx.db.collection.findMany({
      where: { ownerId: ctx.session.user.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { links: true, invitations: true } } },
    }),
  ),
  getById: protectedProcedure.input(id).query(async ({ ctx, input }) => {
    const ownerId = ctx.session.user.id;
    const collection = await ctx.db.collection.findFirst({
      where: { id: input.id, ownerId },
      include: {
        links: {
          where: { link: { ownerId } },
          include: { link: { include: { tags: { include: { tag: true } } } } },
        },
      },
    });
    if (!collection) throw missing();
    return collection;
  }),
  create: protectedProcedure.input(details).mutation(async ({ ctx, input }) => {
    const ownerId = ctx.session.user.id;
    if (
      await ctx.db.collection.findFirst({
        where: { ownerId, name: input.name },
      })
    )
      throw duplicate();
    return ctx.db.collection.create({ data: { ownerId, ...input } });
  }),
  update: protectedProcedure
    .input(details.partial().merge(id))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.session.user.id;
      if (
        input.name &&
        (await ctx.db.collection.findFirst({
          where: { ownerId, name: input.name, id: { not: input.id } },
        }))
      )
        throw duplicate();
      const result = await ctx.db.collection.updateManyAndReturn({
        where: {
          id: input.id,
          ownerId,
          ...(input.visibility === "PRIVATE" && { invitations: { none: {} } }),
        },
        data: { name: input.name, visibility: input.visibility },
      });
      if (!result[0])
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Check access and remove invitations before making a collection private.",
        });
      return result[0];
    }),
  delete: protectedProcedure.input(id).mutation(async ({ ctx, input }) => {
    const collection = await ctx.db.collection.delete({
      where: { id: input.id, ownerId: ctx.session.user.id },
      select: { invitations: { select: { inviteeEmail: true } } },
    });
    const readers = await readerIds(
      ctx.db,
      collection.invitations.map((i) => i.inviteeEmail),
    );
    await notifyUsers(readers, "collection-updated");
    return { success: true };
  }),
  addLink: protectedProcedure
    .input(membership)
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.session.user.id;
      const [collection, link] = await Promise.all([
        ctx.db.collection.findFirst({
          where: { id: input.collectionId, ownerId },
          select: { id: true },
        }),
        ctx.db.link.findFirst({
          where: { id: input.linkId, ownerId },
          select: { id: true },
        }),
      ]);
      if (!collection || !link) throw missing();
      const readers = await collectionReaders(ctx.db, {
        id: input.collectionId,
        ownerId,
      });
      const membership = await ctx.db.linkCollection.upsert({
        where: { linkId_collectionId: input },
        create: input,
        update: {},
      });
      await notifyUsers(readers, "collection-updated");
      return membership;
    }),
  removeLink: protectedProcedure
    .input(membership)
    .mutation(async ({ ctx, input }) => {
      const collection = {
        id: input.collectionId,
        ownerId: ctx.session.user.id,
      };
      const readers = await collectionReaders(ctx.db, collection);
      const result = await ctx.db.linkCollection.deleteMany({
        where: { ...input, collection, link: { ownerId: ctx.session.user.id } },
      });
      if (result.count) await notifyUsers(readers, "collection-updated");
      return { success: true };
    }),

  // Owners manage access here. Invited readers see only their own invitations.
  invitations: protectedProcedure.input(id).query(({ ctx, input }) =>
    ctx.db.invitation.findMany({
      where: {
        collectionId: input.id,
        collection: { ownerId: ctx.session.user.id },
      },
      select: { id: true, inviteeEmail: true, role: true, acceptedAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ),
  invite: protectedProcedure
    .input(
      z.object({
        collectionId: z.string(),
        email: z.string().trim().email().toLowerCase(),
        role: z.enum(["VIEW", "COMMENT"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = ctx.session.user;
      if (input.email === readerEmail(user))
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You already own this collection.",
        });
      const invitation = await ctx.db.$transaction(
        async (tx) => {
          const collection = await tx.collection.findFirst({
            where: {
              id: input.collectionId,
              ownerId: user.id,
              visibility: "SHARED",
            },
            select: { id: true },
          });
          if (!collection) throw missing();
          const target = {
            collectionId: collection.id,
            inviteeEmail: input.email,
          };
          if (await tx.invitation.findFirst({ where: target }))
            throw new TRPCError({
              code: "CONFLICT",
              message: "This person has already been invited.",
            });
          const readers = await readerIds(tx, [input.email]);
          const invitation = await tx.invitation.create({
            data: { ...target, role: input.role },
            select: { id: true },
          });
          return { ...invitation, readers };
        },
        { isolationLevel: "Serializable" },
      );
      // Do not tell the sender whether the invited address has an account.
      await notifyUsers(invitation.readers, "collection-updated");
      return { id: invitation.id };
    }),
  revoke: protectedProcedure.input(id).mutation(async ({ ctx, input }) => {
    const where = {
      id: input.id,
      collection: { ownerId: ctx.session.user.id },
    };
    const readers = await ctx.db.$transaction(async (tx) => {
      const invite = await tx.invitation.findFirst({
        where,
        select: { inviteeEmail: true },
      });
      if (!invite) throw missing();
      await tx.invitation.deleteMany({ where });
      return readerIds(tx, [invite.inviteeEmail]);
    });
    await notifyUsers(readers, "collection-updated");
    return { success: true };
  }),
  incoming: protectedProcedure.query(({ ctx }) => {
    const email = readerEmail(ctx.session.user);
    if (!email) return [];
    return ctx.db.invitation.findMany({
      where: { inviteeEmail: email },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        role: true,
        acceptedAt: true,
        collection: {
          select: { id: true, name: true, owner: { select: { name: true } } },
        },
      },
    });
  }),
  respond: protectedProcedure
    .input(id.extend({ accept: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const email = readerEmail(ctx.session.user);
      if (!email) throw missing();
      const where = { id: input.id, inviteeEmail: email, acceptedAt: null };
      const invite = await ctx.db.invitation.findFirst({
        where,
        select: { collection: { select: { ownerId: true } } },
      });
      if (!invite) throw missing();
      const result = input.accept
        ? await ctx.db.invitation.updateMany({
            where,
            data: { acceptedAt: new Date() },
          })
        : await ctx.db.invitation.deleteMany({ where });
      if (!result.count)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "This invitation is no longer available.",
        });
      await notifyUsers(
        [invite.collection.ownerId, ctx.session.user.id],
        "collection-updated",
      );
    }),
});

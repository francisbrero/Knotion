import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const name = z.string().trim().min(1).max(120);
export const tagsRouter = createTRPCRouter({
  getAll: protectedProcedure.query(({ ctx }) =>
    ctx.db.tag.findMany({
      where: { ownerId: ctx.session.user.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { links: true } } },
    }),
  ),
  create: protectedProcedure
    .input(z.object({ name }))
    .mutation(async ({ ctx, input }) => {
      const data = { ownerId: ctx.session.user.id, name: input.name };
      if (await ctx.db.tag.findFirst({ where: data }))
        throw new TRPCError({
          code: "CONFLICT",
          message: "Tag already exists.",
        });
      return ctx.db.tag.create({ data });
    }),
  update: protectedProcedure
    .input(z.object({ id: z.string(), name }))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.session.user.id;
      if (
        await ctx.db.tag.findFirst({
          where: { ownerId, name: input.name, id: { not: input.id } },
        })
      )
        throw new TRPCError({
          code: "CONFLICT",
          message: "Tag already exists.",
        });
      return ctx.db.tag.update({
        where: { id: input.id, ownerId },
        data: { name: input.name },
      });
    }),
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.tag.delete({
        where: { id: input.id, ownerId: ctx.session.user.id },
      });
      return { success: true };
    }),
});

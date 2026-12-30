import { z } from "zod";
import {
  protectedById,
  createTRPCRouter,
  fail,
  idInput,
  protectedProcedure,
} from "../trpc";

const name = z.string().trim().min(1).max(120);
export const tagsRouter = createTRPCRouter({
  getAll: protectedProcedure.query(({ ctx }) =>
    ctx.db.tag.findMany({
      where: { ownerId: ctx.user.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { links: true } } },
    }),
  ),
  create: protectedProcedure
    .input(z.object({ name }))
    .mutation(async ({ ctx, input }) => {
      const data = { ownerId: ctx.user.id, name: input.name };
      if (await ctx.db.tag.findFirst({ where: data }))
        fail("CONFLICT", "Tag already exists.");
      return ctx.db.tag.create({ data });
    }),
  update: protectedProcedure
    .input(idInput.extend({ name }))
    .mutation(async ({ ctx, input }) => {
      const ownerId = ctx.user.id;
      if (
        await ctx.db.tag.findFirst({
          where: { ownerId, name: input.name, id: { not: input.id } },
        })
      )
        fail("CONFLICT", "Tag already exists.");
      return ctx.db.tag.update({
        where: { id: input.id, ownerId },
        data: { name: input.name },
      });
    }),
  delete: protectedById.mutation(async ({ ctx, input }) => {
    await ctx.db.tag.delete({
      where: { id: input.id, ownerId: ctx.user.id },
    });
    return { success: true };
  }),
});

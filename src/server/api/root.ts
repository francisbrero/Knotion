import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { linksRouter } from "./routers/links";
import { tagsRouter } from "./routers/tags";
import { collectionsRouter } from "./routers/collections";
import { commentRouter } from "./routers/comment";
import { notificationsRouter } from "./routers/notifications";

export const appRouter = createTRPCRouter({
  links: linksRouter,
  tags: tagsRouter,
  collections: collectionsRouter,
  comment: commentRouter,
  notifications: notificationsRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);

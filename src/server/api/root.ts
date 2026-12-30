import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { linksRouter } from "./routers/links";
import { tagsRouter } from "./routers/tags";
import { collectionsRouter } from "./routers/collections";
import { commentRouter } from "./routers/comment";
import { notificationsRouter } from "./routers/notifications";
import { sharingRouter } from "./routers/sharing";

export const appRouter = createTRPCRouter({
  links: linksRouter,
  tags: tagsRouter,
  collections: collectionsRouter,
  comment: commentRouter,
  notifications: notificationsRouter,
  sharing: sharingRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);

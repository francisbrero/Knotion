import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { z, ZodError } from "zod";
import { db } from "~/server/db";

export type AfterResponse = (task: () => Promise<void>) => void;

export async function createTRPCContext(
  { headers }: { headers: Headers },
  afterResponse?: AfterResponse,
) {
  const { getServerAuthSession } = await import("~/server/auth");
  return {
    db,
    headers,
    session: await getServerAuthSession(),
    ...(afterResponse && { afterResponse }),
  };
}

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const validation = error.cause instanceof ZodError ? error.cause : null;
    return {
      ...shape,
      message:
        error.code === "INTERNAL_SERVER_ERROR"
          ? "Something went wrong. Please try again."
          : validation
            ? (validation.issues[0]?.message ?? "Check the form and try again.")
            : shape.message,
      data: { ...shape.data, zodError: validation?.flatten() ?? null },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;

export function fail(code: TRPCError["code"], message: string): never {
  throw new TRPCError({ code, message });
}

export const publicProcedure = t.procedure.use(async ({ next, path }) => {
  const start = Date.now();
  // Simulate network latency in development to expose waterfalls.
  if (t._config.isDev && process.env.NODE_ENV !== "test") {
    const delay = Math.floor(Math.random() * 400) + 100;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  const result = await next();
  console.log(`[TRPC] ${path} took ${Date.now() - start}ms to execute`);
  return result;
});

export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.session?.user?.id) fail("UNAUTHORIZED", "You must be logged in");
  // The extension names the reader it prepared a request for. The cookie may
  // belong to someone else by the time the request is sent.
  const reader = ctx.headers.get("x-reader");
  if (reader && reader !== ctx.session.user.id)
    fail("PRECONDITION_FAILED", "A different reader is signed in.");
  return next({ ctx: { session: ctx.session, user: ctx.session.user } });
});

export const idInput = z.object({ id: z.string() });
export const protectedById = protectedProcedure.input(idInput);

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { env } from "~/env";

/**
 * Prisma over node-postgres, the driver Neon recommends on Vercel, connected to Neon's pooled
 * endpoint (DATABASE_URL). The pool per function instance stays small and drops idle connections
 * quickly, so a suspended function doesn't hold Postgres connections open. (@vercel/functions'
 * attachDatabasePool would do this, but adapter-pg 6.x creates its pool internally and can't
 * hand it over.)
 */
const createPrismaClient = () =>
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 5_000,
      // Fail fast (health answers 503) instead of hanging if Neon stalls; a suspended compute
      // usually wakes in well under a second.
      connectionTimeoutMillis: 10_000,
    }),
    log:
      env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== "production") globalForPrisma.prisma = db;

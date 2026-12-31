import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const required = z.string().min(1);
export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    // Prisma Migrate uses the direct endpoint. The app uses the pool.
    DATABASE_URL_UNPOOLED: z.string().url().optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    NEXTAUTH_SECRET: required.default("development_secret"),
    NEXTAUTH_URL: z.string().url().optional(),
    RESEND_API_KEY: required.optional(),
    INVITE_EMAIL_FROM: z.string().trim().email().optional(),
    GOOGLE_CLIENT_ID: required.default("dummy_client_id"),
    GOOGLE_CLIENT_SECRET: required.default("dummy_client_secret"),
    PUSHER_APP_ID: required,
    PUSHER_KEY: required,
    PUSHER_SECRET: required,
    PUSHER_CLUSTER: required.default("us3"),
  },

  client: {
    NEXT_PUBLIC_PUSHER_KEY: required,
    NEXT_PUBLIC_PUSHER_CLUSTER: required.default("us3"),
  },

  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
    NODE_ENV: process.env.NODE_ENV,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    INVITE_EMAIL_FROM: process.env.INVITE_EMAIL_FROM,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    PUSHER_APP_ID: process.env.PUSHER_APP_ID,
    PUSHER_KEY: process.env.PUSHER_KEY,
    PUSHER_SECRET: process.env.PUSHER_SECRET,
    PUSHER_CLUSTER: process.env.PUSHER_CLUSTER,
    // next.config.js inlines only these two public values.
    NEXT_PUBLIC_PUSHER_KEY:
      process.env.NEXT_PUBLIC_PUSHER_KEY ?? process.env.PUSHER_KEY,
    NEXT_PUBLIC_PUSHER_CLUSTER:
      process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? process.env.PUSHER_CLUSTER,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});

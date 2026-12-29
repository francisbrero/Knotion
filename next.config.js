/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import { env } from "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
  // Inline the resolved client values so a deployment that only sets PUSHER_KEY / PUSHER_CLUSTER
  // still ships them to the browser (Next only inlines NEXT_PUBLIC_* vars on its own).
  env: Object.fromEntries(
    Object.entries({
      NEXT_PUBLIC_PUSHER_KEY: env.NEXT_PUBLIC_PUSHER_KEY,
      NEXT_PUBLIC_PUSHER_CLUSTER: env.NEXT_PUBLIC_PUSHER_CLUSTER,
    }).filter(([, value]) => value !== undefined),
  ),
  // metascraper pulls in re2, a native module webpack can't bundle; load these from node_modules at runtime.
  serverExternalPackages: [
    "metascraper",
    "metascraper-title",
    "metascraper-description",
    "re2",
  ],
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    domains: [
      "lh3.googleusercontent.com", // Google user profile images
      "googleusercontent.com",
    ],
  },
};

export default config;

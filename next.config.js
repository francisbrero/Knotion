/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

/** @type {import("next").NextConfig} */
const config = {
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

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  forbidOnly: true,
  workers: 2,
  preserveOutput: "failures-only",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", channel: "chromium" } },
    {
      name: "firefox",
      use: { browserName: "firefox" },
      testIgnore: "extension.spec.ts",
    },
    {
      name: "webkit",
      use: { browserName: "webkit" },
      testIgnore: "extension.spec.ts",
    },
  ],
});

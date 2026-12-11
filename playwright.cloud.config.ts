import { defineConfig } from "@playwright/test";
// Cloud certification: runs against CLOUD_BASE_URL (a deployed Preview or a local `next start` WITHOUT dev bypass).
export default defineConfig({
  testDir: "e2e-cloud",
  timeout: 240_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: process.env.CLOUD_BASE_URL ?? "http://localhost:3300", screenshot: "on" },
  outputDir: "test-results-cloud",
});

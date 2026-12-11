import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3299", screenshot: "on", trace: "off" },
  outputDir: "test-results-ui",
  webServer: {
    command: "node node_modules/next/dist/bin/next dev -p 3299",
    url: "http://localhost:3299/login",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { AEGIS_DEV_BYPASS_AUTH: "true", AEGIS_MAX_UPLOAD_MB: "1" },
  },
});

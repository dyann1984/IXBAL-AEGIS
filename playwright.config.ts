import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3200", screenshot: "on", trace: "off" },
  outputDir: "test-results",
  webServer: {
    command: "npm run dev -- -p 3200",
    url: "http://localhost:3200/login",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { AEGIS_DEV_BYPASS_AUTH: "true", AEGIS_MAX_UPLOAD_MB: "1" },
  },
});

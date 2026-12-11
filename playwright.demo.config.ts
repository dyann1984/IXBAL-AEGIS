import { defineConfig } from "@playwright/test";

/**
 * P7 jury E2E: REAL Supabase Auth, no AEGIS_DEV_BYPASS_AUTH. Reads NEXT_PUBLIC_SUPABASE_* from .env.local.
 * Run: npx playwright test -c playwright.demo.config.ts
 */
export default defineConfig({
  testDir: "e2e-demo",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3201", screenshot: "on", trace: "off" },
  outputDir: "test-results-demo",
  webServer: {
    command: "npm run dev -- -p 3201",
    url: "http://localhost:3201/login",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { AEGIS_DEV_BYPASS_AUTH: "false", AEGIS_DIST_DIR: ".next-demo" },
  },
});
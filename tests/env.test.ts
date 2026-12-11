import { describe, expect, it } from "vitest";
import { devBypassAuth, getPublicConfig } from "@/lib/env";

describe("env", () => {
  it("reports Supabase as unconfigured and disables OAuth providers without credentials", () => {
    const c = getPublicConfig({ NEXT_PUBLIC_AUTH_GOOGLE: "true" });
    expect(c.supabaseConfigured).toBe(false);
    expect(c.googleEnabled).toBe(false);
    expect(c.microsoftEnabled).toBe(false);
  });
  it("enables a provider only when Supabase is configured and flagged", () => {
    const c = getPublicConfig({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "x".repeat(40),
      NEXT_PUBLIC_AUTH_GOOGLE: "true",
    });
    expect(c.googleEnabled).toBe(true);
    expect(c.microsoftEnabled).toBe(false);
  });
  it("dev auth bypass is impossible in production", () => {
    expect(devBypassAuth({ NODE_ENV: "production", AEGIS_DEV_BYPASS_AUTH: "true" })).toBe(false);
    expect(devBypassAuth({ NODE_ENV: "development", AEGIS_DEV_BYPASS_AUTH: "true" })).toBe(true);
    expect(devBypassAuth({ NODE_ENV: "development" })).toBe(false);
  });
});

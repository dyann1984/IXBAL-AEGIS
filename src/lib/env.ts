import { z } from "zod";

/** Public (browser-safe) configuration only. Secrets never go through this file. */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20).optional(),
  NEXT_PUBLIC_AUTH_GOOGLE: z.enum(["true", "false"]).optional(),
  NEXT_PUBLIC_AUTH_MICROSOFT: z.enum(["true", "false"]).optional(),
});

export function getPublicConfig(env: Record<string, string | undefined> = process.env) {
  const p = publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: env.NEXT_PUBLIC_SUPABASE_URL || undefined,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY || undefined,
    NEXT_PUBLIC_AUTH_GOOGLE: env.NEXT_PUBLIC_AUTH_GOOGLE || undefined,
    NEXT_PUBLIC_AUTH_MICROSOFT: env.NEXT_PUBLIC_AUTH_MICROSOFT || undefined,
  });
  const v = p.success ? p.data : {};
  const supabaseConfigured = Boolean(v.NEXT_PUBLIC_SUPABASE_URL && v.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return {
    supabaseConfigured,
    supabaseUrl: v.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: v.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    // A provider is only offered when Supabase itself is configured AND it is flagged on.
    googleEnabled: supabaseConfigured && v.NEXT_PUBLIC_AUTH_GOOGLE === "true",
    microsoftEnabled: supabaseConfigured && v.NEXT_PUBLIC_AUTH_MICROSOFT === "true",
  };
}

/**
 * Local-development-only escape hatch so private routes can be viewed without Supabase.
 * Hard-disabled in production builds regardless of the variable.
 */
export function devBypassAuth(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV !== "production" && env.AEGIS_DEV_BYPASS_AUTH === "true";
}

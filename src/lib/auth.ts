import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { devBypassAuth, getPublicConfig } from "./env";
import { DEFAULT_LANG, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get("lang")?.value;
  return c === "en" || c === "es" ? c : DEFAULT_LANG;
}

export type SessionUser = { id: string; email: string | null; devBypass: boolean; isDemo: boolean };

/** Verified user or null. Used by API routes (401) and by requireUser (redirect). */
export async function currentUser(): Promise<SessionUser | null> {
  if (devBypassAuth()) return { id: "dev-local", email: "dev@local.invalid", devBypass: true, isDemo: false };
  const cfg = getPublicConfig();
  if (!cfg.supabaseConfigured) return null;
  const store = await cookies();
  const supabase = createServerClient(cfg.supabaseUrl!, cfg.supabaseAnonKey!, {
    cookies: { getAll: () => store.getAll(), setAll: () => {} },
  });
  // getUser() re-validates the JWT with Supabase Auth (never trust getSession() alone).
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64), email: data.user.email ?? null, devBypass: false,
    // app_metadata is writable only with the service role, so a user can never flag itself as demo (or escape the flag).
    isDemo: data.user.app_metadata?.demo === true };
}

/** Server-side authentication check. Redirects to /login when there is no verified user. */
export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (u) return u;
  redirect(getPublicConfig().supabaseConfigured ? "/login" : "/login?reason=auth_off");
}

/** Supabase client bound to the caller's own session (RLS applies). Null when Supabase is not configured. */
export async function userSupabase() {
  const cfg = getPublicConfig();
  if (!cfg.supabaseConfigured) return null;
  const store = await cookies();
  return createServerClient(cfg.supabaseUrl!, cfg.supabaseAnonKey!, { cookies: { getAll: () => store.getAll(), setAll: () => {} } });
}

/** Atomically consumes one AI call from the persistent daily quota (limit is enforced inside the database). */
export async function consumeAiQuota(): Promise<{ ok: boolean; remaining: number }> {
  const sb = await userSupabase();
  if (!sb) return { ok: true, remaining: -1 }; // local dev without Supabase: no quota backend
  const { data, error } = await sb.rpc("consume_ai_quota");
  if (error || typeof data !== "number" || data < 0) return { ok: false, remaining: 0 };
  return { ok: true, remaining: data };
}
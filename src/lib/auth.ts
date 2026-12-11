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

export type SessionUser = { id: string; email: string | null; devBypass: boolean };

/** Verified user or null. Used by API routes (401) and by requireUser (redirect). */
export async function currentUser(): Promise<SessionUser | null> {
  if (devBypassAuth()) return { id: "dev-local", email: "dev@local.invalid", devBypass: true };
  const cfg = getPublicConfig();
  if (!cfg.supabaseConfigured) return null;
  const store = await cookies();
  const supabase = createServerClient(cfg.supabaseUrl!, cfg.supabaseAnonKey!, {
    cookies: { getAll: () => store.getAll(), setAll: () => {} },
  });
  // getUser() re-validates the JWT with Supabase Auth (never trust getSession() alone).
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64), email: data.user.email ?? null, devBypass: false };
}

/** Server-side authentication check. Redirects to /login when there is no verified user. */
export async function requireUser(): Promise<SessionUser> {
  const u = await currentUser();
  if (u) return u;
  redirect(getPublicConfig().supabaseConfigured ? "/login" : "/login?reason=auth_off");
}

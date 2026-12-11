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

/** Server-side authentication check. Redirects to /login when there is no verified user. */
export async function requireUser(): Promise<SessionUser> {
  if (devBypassAuth()) return { id: "dev-local", email: "dev@local.invalid", devBypass: true };

  const cfg = getPublicConfig();
  if (!cfg.supabaseConfigured) redirect("/login?reason=auth_off");

  const store = await cookies();
  const supabase = createServerClient(cfg.supabaseUrl!, cfg.supabaseAnonKey!, {
    cookies: {
      getAll: () => store.getAll(),
      // Cookie refresh happens in Route Handlers / Server Actions; layouts are read-only.
      setAll: () => {},
    },
  });
  // getUser() re-validates the JWT with Supabase Auth (never trust getSession() alone).
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  return { id: data.user.id, email: data.user.email ?? null, devBypass: false };
}

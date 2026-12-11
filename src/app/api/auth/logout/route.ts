import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { guard, json } from "@/lib/api";
import { getPublicConfig } from "@/lib/env";

export const runtime = "nodejs";

/** Ends the Supabase session (clears the auth cookies). Same-origin only (guard). */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "logout", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const cfg = getPublicConfig();
  if (!cfg.supabaseConfigured || user.devBypass) return json({ ok: true });
  const store = await cookies();
  const sb = createServerClient(cfg.supabaseUrl!, cfg.supabaseAnonKey!, {
    cookies: { getAll: () => store.getAll(), setAll: (all) => all.forEach((c) => store.set(c.name, c.value, c.options)) },
  });
  await sb.auth.signOut();
  return json({ ok: true });
}
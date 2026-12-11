import "server-only";
import { NextResponse } from "next/server";
import { currentUser, type SessionUser } from "./auth";
import { rateLimit } from "./ratelimit";

export const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

/** Auth + same-origin (CSRF) + rate limit. Returns the user or a ready Response. */
export async function guard(req: Request, opts: { bucket: string; max: number; windowMs: number; mutating?: boolean }): Promise<SessionUser | Response> {
  if (opts.mutating) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (!origin || !host || new URL(origin).host !== host) return json({ error: "Origen no permitido." }, 403);
  }
  const user = await currentUser();
  if (!user) return json({ error: "No autenticado." }, 401);
  const rl = rateLimit(`${opts.bucket}:${user.id}`, opts.max, opts.windowMs);
  if (!rl.ok) return json({ error: "Demasiadas solicitudes." }, 429, { "Retry-After": String(rl.retryAfterSec) });
  return user;
}

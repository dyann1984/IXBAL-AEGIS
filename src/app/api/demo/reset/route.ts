import { guard, json } from "@/lib/api";
import { resetDemoState } from "@/store";

export const runtime = "nodejs";

/** Clears only the demo user's own review decisions. The base demo cases live in code and are never touched. */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "demo-reset", max: 10, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  if (!user.isDemo) return json({ error: "No disponible." }, 403);
  await resetDemoState(user);
  return json({ ok: true });
}
import { guard, json } from "@/lib/api";
import { buildIcs } from "@/studio/ics";
import { isValidId, listAnalysesFor, loadAnalysisFor } from "@/store";

export const runtime = "nodejs";

/** GET /api/chronos/ics[?doc=<id>] → provisional calendar of the caller's own documents (owner-scoped). */
export async function GET(req: Request) {
  const user = await guard(req, { bucket: "ics", max: 30, windowMs: 60_000 });
  if (user instanceof Response) return user;
  const doc = new URL(req.url).searchParams.get("doc");
  let analyses;
  if (doc) {
    if (!isValidId(doc)) return json({ error: "No encontrado." }, 404);
    const a = await loadAnalysisFor(user, doc);
    if (!a) return json({ error: "No encontrado." }, 404);
    analyses = [a];
  } else analyses = await listAnalysesFor(user);
  return new Response(buildIcs(analyses), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="chronos-provisional.ics"', "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

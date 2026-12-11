import { applyCorrections } from "@/core/corrections";
import { buildReport } from "@/core/report";
import { sha256 } from "@/core/ingest";
import { guard, json } from "@/lib/api";
import { deleteAnalysis, isValidId } from "@/store/local";
import { loadAnalysisFor, loadStateFor, saveCorrectedFor, saveStateFor } from "@/store";

type Ctx = { params: Promise<{ id: string }> };

/** GET ?format=report → Markdown traceability report. */
export async function GET(req: Request, ctx: Ctx) {
  const user = await guard(req, { bucket: "report", max: 60, windowMs: 60_000 });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  const a = await loadAnalysisFor(user, id);
  if (!a) return json({ error: "No encontrado." }, 404);
  const s = await loadStateFor(user, id);
  return new Response(buildReport(a, s.decisions), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="reporte-${id.slice(0, 8)}.md"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** POST → generate a NEW corrected version (the original is never touched). */
export async function POST(req: Request, ctx: Ctx) {
  const user = await guard(req, { bucket: "corrected", max: 30, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  const a = await loadAnalysisFor(user, id);
  if (!a) return json({ error: "No encontrado." }, 404);
  const s = await loadStateFor(user, id);
  const r = applyCorrections(a, s.decisions);
  const n = s.versions.length + 1;
  await saveCorrectedFor(user, id, n, r.text);
  s.versions.push({ n, at: new Date().toISOString(), label: `v${n} (${r.applied.length} correcciones)`, sha256: sha256(Buffer.from(r.text)) });
  try { await saveStateFor(user, id, s); } catch { return json({ error: "No se pudo guardar." }, 500); }
  return json({ version: n, applied: r.applied, skipped: r.skipped, text: r.text, originalSha256: a.sha256 });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const user = await guard(req, { bucket: "delete", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  // The demo base data can never be deleted or modified permanently.
  if (user.isDemo) return json({ error: "Los datos base de la demo están protegidos y no se pueden eliminar.", code: "DEMO_PROTECTED" }, 403);
  if (!(await loadAnalysisFor(user, id))) return json({ error: "No encontrado." }, 404);
  await deleteAnalysis(user.id, id);
  return json({ ok: true });
}

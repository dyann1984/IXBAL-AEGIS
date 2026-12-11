import { applyCorrections } from "@/core/corrections";
import { buildReport } from "@/core/report";
import { sha256 } from "@/core/ingest";
import { guard, json } from "@/lib/api";
import { deleteAnalysis, isValidId, loadAnalysis, loadState, saveCorrected, saveState } from "@/store/local";

type Ctx = { params: Promise<{ id: string }> };

/** GET ?format=report → Markdown traceability report. */
export async function GET(req: Request, ctx: Ctx) {
  const user = await guard(req, { bucket: "report", max: 60, windowMs: 60_000 });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  const a = await loadAnalysis(user.id, id);
  if (!a) return json({ error: "No encontrado." }, 404);
  const s = await loadState(user.id, id);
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
  const a = await loadAnalysis(user.id, id);
  if (!a) return json({ error: "No encontrado." }, 404);
  const s = await loadState(user.id, id);
  const r = applyCorrections(a, s.decisions);
  const n = s.versions.length + 1;
  await saveCorrected(user.id, id, n, r.text);
  s.versions.push({ n, at: new Date().toISOString(), label: `v${n} (${r.applied.length} correcciones)`, sha256: sha256(Buffer.from(r.text)) });
  await saveState(user.id, id, s);
  return json({ version: n, applied: r.applied, skipped: r.skipped, text: r.text, originalSha256: a.sha256 });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const user = await guard(req, { bucket: "delete", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  if (!(await loadAnalysis(user.id, id))) return json({ error: "No encontrado." }, 404);
  await deleteAnalysis(user.id, id);
  return json({ ok: true });
}

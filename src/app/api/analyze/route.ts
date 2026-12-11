import { extractDocument } from "@/core/extract";
import { IngestError, maxUploadBytes, validateUpload } from "@/core/ingest";
import { analyzeDocument } from "@/core/orchestrator";
import { guard, json } from "@/lib/api";
import { safeLog } from "@/lib/redact";
import { findDuplicate, localModeEnabled, saveAnalysis } from "@/store/local";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const user = await guard(req, { bucket: "analyze", max: 10, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;

  if (!localModeEnabled()) {
    return json({ error: "El almacenamiento privado de Supabase aún no está implementado. Use el modo local de desarrollo." }, 503);
  }
  const max = maxUploadBytes();
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > max + 64 * 1024) return json({ error: "El archivo excede el límite permitido." }, 413);

  let file: File | null = null;
  try {
    const fd = await req.formData();
    const f = fd.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return json({ error: "Solicitud inválida." }, 400);
  }
  if (!file) return json({ error: "Falta el archivo." }, 400);

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const v = validateUpload(buf, file.name, file.type, max);
    const dup = await findDuplicate(user.id, v.sha256);
    if (dup) return json({ id: dup.id, duplicate: true });
    const doc = await extractDocument(buf, v.mime);
    const analysis = await analyzeDocument(doc, { name: v.safeName, mime: v.mime, sha256: v.sha256, sizeBytes: buf.length }, { signal: req.signal });
    await saveAnalysis(user.id, analysis, buf);
    safeLog("analysis.completed", { id: analysis.id, mime: v.mime, bytes: buf.length, findings: analysis.findings.length, ms: analysis.totalMs });
    return json({ id: analysis.id, duplicate: false });
  } catch (e) {
    if (e instanceof IngestError) return json({ error: e.message, code: e.code }, e.code === "TOO_LARGE" ? 413 : 422);
    safeLog("analysis.error", { message: e instanceof Error ? e.message : "unknown" });
    return json({ error: "No se pudo procesar el documento." }, 500);
  }
}

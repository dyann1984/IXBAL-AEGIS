import { extractDocument } from "@/core/extract";
import { IngestError, maxUploadBytes, validateUpload } from "@/core/ingest";
import { analyzeDocument } from "@/core/orchestrator";
import { officialSources } from "@/helios/engine";
import { guard, json } from "@/lib/api";
import { safeLog } from "@/lib/redact";
import { AI_MODES, selectProvider, type AiMode } from "@/providers/manager";
import { canPersist, findDuplicateFor, saveAnalysisFor } from "@/store";

export const runtime = "nodejs";
export const maxDuration = 300; // Vercel Hobby limit; local dev/self-hosted runs are not bound by it

/** Streams NDJSON: {t:"stage",...} progress events that mirror REAL pipeline steps, then {t:"done",id} or {t:"error"}. */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "analyze", max: 10, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  if (user.isDemo) return json({ error: "La cuenta de demostración no admite cargar documentos propios (solo casos sintéticos). Demo accounts cannot upload documents.", code: "DEMO_NO_UPLOAD" }, 403);
  if (!canPersist(user)) return json({ error: "El almacenamiento privado no está disponible para esta sesión." }, 503);

  const max = maxUploadBytes();
  if (Number(req.headers.get("content-length") ?? 0) > max + 64 * 1024) return json({ error: "El archivo excede el límite permitido." }, 413);

  let file: File | null = null;
  let mode: AiMode = "deterministic";
  let externalConsent = false;
  try {
    const fd = await req.formData();
    const f = fd.get("file");
    file = f instanceof File ? f : null;
    const m = String(fd.get("mode") ?? "deterministic");
    mode = (AI_MODES as string[]).includes(m) ? (m as AiMode) : "deterministic";
    externalConsent = fd.get("externalConsent") === "true"; // explicit, per-analysis consent
  } catch { return json({ error: "Solicitud inválida." }, 400); }
  if (!file) return json({ error: "Falta el archivo." }, 400);

  // Validate synchronously so format errors are proper HTTP errors.
  let buf: Buffer; let v: ReturnType<typeof validateUpload>;
  try { buf = Buffer.from(await file.arrayBuffer()); v = validateUpload(buf, file.name, file.type, max); }
  catch (e) {
    if (e instanceof IngestError) return json({ error: e.message, code: e.code }, e.code === "TOO_LARGE" ? 413 : 422);
    return json({ error: "No se pudo leer el archivo." }, 400);
  }
  // OCR (tesseract + native canvas) did not complete on the Vercel runtime in testing (170 s, no result): do not hang, say so.
  const ocrAvailable = !process.env.VERCEL;
  if (!ocrAvailable && (v.mime === "image/png" || v.mime === "image/jpeg")) return json({ error: "El OCR de imágenes no está disponible en este despliegue en la nube (no se verificó su funcionamiento). Use un PDF/DOCX/TXT con texto, o el modo local.", code: "OCR_UNAVAILABLE" }, 422);
  const dup = await findDuplicateFor(user, v.sha256);
  if (dup) return json({ id: dup.id, duplicate: true });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o: object) => ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        send({ t: "stage", stage: "validated", sha256: v.sha256 });
        const doc = await extractDocument(buf, v.mime, undefined, {
          ocr: ocrAvailable,
          signal: req.signal,
          onProgress: (p) => send({ t: "stage", stage: p.stage, page: p.page, of: p.of }),
        });
        if (doc.pages.every((p) => p.text.trim().length === 0)) throw new IngestError("NO_TEXT", "El documento no tiene capa de texto (parece escaneado).");
        send({ t: "stage", stage: "analyze" });
        const selection = await selectProvider(mode, { externalConsent, signal: req.signal });
        if (mode !== "deterministic") send({ t: "stage", stage: "ai", provider: selection.provider?.id ?? null, model: selection.provider?.model ?? null, reason: selection.reason });
        const analysis = await analyzeDocument(doc, { name: v.safeName, mime: v.mime, sha256: v.sha256, sizeBytes: buf.length },
          { signal: req.signal, selection, sources: mode === "deterministic" ? undefined : officialSources(req.signal) });
        send({ t: "stage", stage: "save" });
        await saveAnalysisFor(user, analysis, buf);
        safeLog("analysis.completed", { id: analysis.id, mime: v.mime, bytes: buf.length, findings: analysis.findings.length, ms: analysis.totalMs, mode: analysis.mode });
        send({ t: "done", id: analysis.id });
      } catch (e) {
        const msg = e instanceof IngestError ? e.message : "No se pudo procesar el documento.";
        if (!(e instanceof IngestError)) safeLog("analysis.error", { message: e instanceof Error ? e.message : "unknown" });
        send({ t: "error", error: msg, code: e instanceof IngestError ? e.code : "FAIL" });
      } finally { ctrl.close(); }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

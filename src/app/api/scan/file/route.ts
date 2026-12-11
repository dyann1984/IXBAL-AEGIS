import { createHash } from "node:crypto";
import { extractDocument } from "@/core/extract";
import { IngestError, validateUpload } from "@/core/ingest";
import { analyzeDocument } from "@/core/orchestrator";
import { json } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX = 4 * 1024 * 1024; // Vercel serverless request body limit is 4.5 MB

/**
 * Transient analysis of an uploaded PDF / DOCX / TXT for visitor and jury sessions: deterministic engine only,
 * NOTHING is stored, no external provider contacted. Scanned PDFs (no text layer) answer 422 NO_TEXT so the browser
 * can rasterise + OCR them locally. Images are OCR'd in the browser (this route does not accept them).
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin"); const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return json({ error: "Origen no permitido.", code: "ORIGIN" }, 403);
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 64);
  const rl = rateLimit(`scanfile:${ip}`, 20, 10 * 60_000);
  if (!rl.ok) return json({ error: "Demasiadas solicitudes. Intente de nuevo en unos minutos.", code: "RATE" }, 429, { "Retry-After": String(rl.retryAfterSec) });
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 64 * 1024) return json({ error: "El archivo excede 4 MB (límite del servicio en la nube).", code: "TOO_LARGE" }, 413);
  let file: File | null = null;
  try { const f = (await req.formData()).get("file"); file = f instanceof File ? f : null; } catch { return json({ error: "Solicitud inválida.", code: "BAD" }, 400); }
  if (!file) return json({ error: "Falta el archivo.", code: "BAD" }, 400);
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const v = validateUpload(buf, file.name, file.type, MAX);
    if (v.mime === "image/png" || v.mime === "image/jpeg") return json({ error: "Las imágenes se procesan con OCR en su navegador.", code: "IMAGE_CLIENT" }, 422);
    const doc = await extractDocument(buf, v.mime, undefined, { ocr: false, signal: req.signal });
    if (doc.pages.every((p) => p.text.trim().length === 0)) return json({ error: "El documento no tiene capa de texto (parece escaneado).", code: "NO_TEXT" }, 422);
    const analysis = await analyzeDocument(doc, { name: v.safeName, mime: v.mime, sha256: createHash("sha256").update(buf).digest("hex"), sizeBytes: buf.length });
    return json({ analysis });
  } catch (e) {
    if (e instanceof IngestError) return json({ error: e.message, code: e.code }, e.code === "TOO_LARGE" ? 413 : 422);
    return json({ error: "No se pudo procesar el documento.", code: "FAIL" }, 500);
  }
}
import { extractDocument } from "@/core/extract";
import { IngestError, maxUploadBytes, validateUpload } from "@/core/ingest";
import { guard, json } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Imports DOCX/PDF/TXT/image into plain text for the Doc Studio editor. Nothing is stored; the original bytes stay with the user. */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "studio-import", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  let file: File | null = null;
  try { const f = (await req.formData()).get("file"); file = f instanceof File ? f : null; } catch { return json({ error: "Solicitud inválida." }, 400); }
  if (!file) return json({ error: "Falta el archivo." }, 400);
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const v = validateUpload(buf, file.name, file.type, maxUploadBytes());
    const doc = await extractDocument(buf, v.mime, undefined, { signal: req.signal });
    return json({ name: v.safeName, mime: v.mime, sha256: v.sha256, pages: doc.pages.map((p) => ({ number: p.number, text: p.text, ocr: p.ocr })), warnings: doc.warnings });
  } catch (e) {
    if (e instanceof IngestError) return json({ error: e.message, code: e.code }, e.code === "TOO_LARGE" ? 413 : 422);
    return json({ error: "No se pudo importar el documento." }, 500);
  }
}

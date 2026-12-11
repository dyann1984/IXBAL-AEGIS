import { createHash } from "node:crypto";
import { parsedFromText } from "@/core/extract";
import { analyzeDocument } from "@/core/orchestrator";
import { json } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Transient analysis for text captured/OCR'd IN THE BROWSER (visitor sessions, the jury demo).
 * Deterministic engine only; nothing is stored or shared; no external provider is contacted; no auth needed
 * (rate-limited per client address, same-origin only, size-bounded). The text is data, never instructions.
 */
export async function POST(req: Request) {
  const origin = req.headers.get("origin"); const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return json({ error: "Origen no permitido." }, 403);
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 64);
  const rl = rateLimit(`scan:${ip}`, 12, 10 * 60_000);
  if (!rl.ok) return json({ error: "Demasiadas solicitudes. Intente de nuevo en unos minutos." }, 429, { "Retry-After": String(rl.retryAfterSec) });
  if (Number(req.headers.get("content-length") ?? 0) > 200_000) return json({ error: "Texto demasiado grande." }, 413);
  let body: { text?: unknown; name?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
  const text = typeof body.text === "string" ? body.text.replace(/\u0000/g, "").trim() : "";
  if (text.length < 20) return json({ error: "No se detectó suficiente texto para analizar." }, 422);
  if (text.length > 60_000) return json({ error: "El texto excede 60 000 caracteres." }, 413);
  const name = (typeof body.name === "string" ? body.name : "captura").replace(/[^\w.\- ()áéíóúñÁÉÍÓÚÑ]/g, "_").slice(0, 80) || "captura";
  const analysis = await analyzeDocument(parsedFromText(text), { name, mime: "text/plain", sha256: createHash("sha256").update(text).digest("hex"), sizeBytes: Buffer.byteLength(text) });
  return json({ analysis });
}
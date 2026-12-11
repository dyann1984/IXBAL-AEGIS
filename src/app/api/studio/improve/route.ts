import { z } from "zod";
import { guard, json } from "@/lib/api";
import { consumeAiQuota } from "@/lib/auth";
import { selectProvider } from "@/providers/manager";
import { wrapUntrusted } from "@/providers/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const Body = z.object({ text: z.string().min(10).max(1500), lang: z.enum(["es", "en"]).default("es") });
const Out = z.object({ rewrite: z.string().min(1).max(2000), notes: z.string().max(400) });

/** "Mejorar claridad": proposes a rewrite of the SELECTED text using the LOCAL model only. Never auto-applied; never simulated. */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "studio-improve", max: 10, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Seleccione entre 10 y 1500 caracteres." }, 400);
  if (user.isDemo) { const q = await consumeAiQuota(); if (!q.ok) return json({ error: "Límite diario de IA alcanzado.", code: "AI_QUOTA" }, 429); }
  const sel = await selectProvider("local-private", { signal: req.signal });
  if (!sel.provider) return json({ error: `No hay modelo generativo disponible (${sel.reason ?? "sin proveedor"}). No se simula IA.`, code: "NO_MODEL" }, 503);
  const r = await sel.provider.generate({
    system: "Reescribe el fragmento para mayor claridad SIN cambiar hechos, nombres, montos, fechas, plazos ni obligaciones. Si algo es ambiguo, déjalo igual y menciónalo en notes.",
    user: wrapUntrusted("fragmento", p.data.text), schema: Out, signal: req.signal, timeoutMs: Number(process.env.AEGIS_AI_TIMEOUT_MS ?? 150_000), maxOutputTokens: 600,
  });
  if (!r.ok) return json({ error: `El modelo no respondió (${r.code}).`, code: "MODEL_FAILED" }, 502);
  // Guard: numbers must be preserved verbatim (amounts, dates, article numbers).
  const nums = (s: string) => (s.match(/\d[\d.,]*/g) ?? []).sort().join("|");
  const preserved = nums(p.data.text) === nums(r.data.rewrite);
  return json({ rewrite: r.data.rewrite, notes: r.data.notes, provider: r.provider, model: r.model, latencyMs: r.latencyMs, numbersPreserved: preserved, requiresApproval: true });
}

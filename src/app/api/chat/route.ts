import { z } from "zod";
import { answerQuestion } from "@/core/chat";
import { guard, json } from "@/lib/api";
import { consumeAiQuota } from "@/lib/auth";
import { selectProvider } from "@/providers/manager";
import { isValidId, loadAnalysisFor } from "@/store";

export const runtime = "nodejs";
export const maxDuration = 180;

const Body = z.object({
  analysisId: z.string().max(60),
  message: z.string().min(1).max(500),
  lang: z.enum(["es", "en"]).default("es"),
  useModel: z.boolean().default(true),
});

export async function POST(req: Request) {
  const user = await guard(req, { bucket: "chat", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || !isValidId(p.data.analysisId)) return json({ error: "Solicitud inválida." }, 400);
  const a = await loadAnalysisFor(user, p.data.analysisId); // only the caller's own documents
  if (!a) return json({ error: "No encontrado." }, 404);
  // Persistent daily AI quota (limit enforced in the database; much stricter for the demo account).
  if (p.data.useModel) {
    const q = await consumeAiQuota();
    if (!q.ok) return json({ error: p.data.lang === "es" ? "Límite diario de funciones de IA alcanzado. Intenta mañana o desactiva el modelo." : "Daily AI usage limit reached. Try tomorrow or turn the model off.", code: "AI_QUOTA" }, 429);
  }
  // Chat uses the LOCAL provider only: document text never goes to an external provider from the chatbot.
  const sel = p.data.useModel ? await selectProvider("local-private", { signal: req.signal }) : { provider: null, reason: "Modelo desactivado por el usuario" };
  const reply = await answerQuestion(a, p.data.message, p.data.lang, sel.provider, req.signal);
  return json(reply);
}

import { z } from "zod";
import { guard, json } from "@/lib/api";
import { loadAnalysis, loadState, saveState, isValidId } from "@/store/local";

const Body = z.object({
  findingId: z.string().min(1).max(80),
  approval: z.enum(["accepted", "rejected", "pending"]),
  editedText: z.string().max(2000).optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await guard(req, { bucket: "decision", max: 120, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  if (!isValidId(id)) return json({ error: "No encontrado." }, 404);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Solicitud inválida." }, 400);
  const a = await loadAnalysis(user.id, id); // owner-scoped: other users' ids resolve to null
  if (!a) return json({ error: "No encontrado." }, 404);
  const f = a.findings.find((x) => x.id === parsed.data.findingId);
  if (!f) return json({ error: "Hallazgo no encontrado." }, 404);
  if (parsed.data.editedText !== undefined && !f.correction) return json({ error: "Este hallazgo no tiene corrección." }, 400);
  const s = await loadState(user.id, id);
  if (parsed.data.approval === "pending") delete s.decisions[f.id];
  else s.decisions[f.id] = { approval: parsed.data.approval, editedText: parsed.data.editedText, at: new Date().toISOString() };
  await saveState(user.id, id, s);
  return json({ ok: true });
}

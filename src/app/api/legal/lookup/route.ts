import { verifyReference } from "@/helios/engine";
import { officialSources } from "@/helios/engine";
import { guard, json } from "@/lib/api";

export const runtime = "nodejs";
export const maxDuration = 60;

/** KIN/HELIOS lookup: verifies "law + article" against the official registry (Cámara de Diputados) through the existing HELIOS engine. Only the law name and article number leave the server. */
export async function POST(req: Request) {
  const user = await guard(req, { bucket: "lookup", max: 20, windowMs: 60_000, mutating: true });
  if (user instanceof Response) return user;
  let body: { law?: unknown; article?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Solicitud inválida." }, 400); }
  const law = typeof body.law === "string" ? body.law.trim().slice(0, 160) : "";
  const article = typeof body.article === "string" ? body.article.trim().slice(0, 40) : "";
  if (law.length < 4) return json({ error: "Escriba el nombre de la ley o código (p. ej. «Código Civil Federal»)." }, 422);
  if (!/^\d{1,4}(\s*(bis|ter|qu[aá]ter))?$/i.test(article)) return json({ error: "Indique el número de artículo (p. ej. 1792)." }, 422);
  const verdict = await verifyReference({ law, article: `artículo ${article}` }, { jurisdictionHint: "federal", documentDates: [], clause: `${law} artículo ${article}` }, officialSources(req.signal));
  return json({ query: { law, article }, verdict });
}
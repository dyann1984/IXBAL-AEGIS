import { applyCorrections, approvalOf, type DecisionMap } from "@/core/corrections";
import type { Analysis } from "@/core/types";
import type { Block } from "./blocks";

const p = (t: string, bold = false, italic = false): Block => ({ kind: "p", runs: [{ text: t, bold: bold || undefined, italic: italic || undefined }] });
const h = (k: "h1" | "h2" | "h3", t: string): Block => ({ kind: k, runs: [{ text: t }] });
const li = (t: string): Block => ({ kind: "li", runs: [{ text: t }] });
const kv = (k: string, v: string): Block => ({ kind: "p", runs: [{ text: `${k}: `, bold: true }, { text: v }] });

const VERIF: Record<string, string> = { VERIFIED: "Verificado contra el texto/fuente", NEEDS_REVIEW: "Requiere revisión humana", UNSUPPORTED: "Sin respaldo", CONFLICT: "Conflicto entre agentes", REJECTED: "Rechazado por Red Team" };
const SEV: Record<string, string> = { critical: "Crítico", high: "Alto", medium: "Medio", low: "Bajo" };
const CAT: Record<string, string> = { "verifiable-fact": "Hecho verificable", "risk-indicator": "Indicador de riesgo", hypothesis: "Hipótesis", "insufficient-info": "Información insuficiente" };

export const REVIEW_NOTICE = "Aviso: este reporte es un análisis preventivo automatizado. No constituye asesoría jurídica ni garantiza resultados. Todo hallazgo, cita legal y corrección debe ser revisado por una persona profesional del derecho antes de usarse.";

/** Professional legal report as neutral blocks (exported to PDF/DOCX). Unverified items are never worded as confirmed facts. */
export function reportBlocks(a: Analysis, d: DecisionMap): Block[] {
  const { applied, skipped } = applyCorrections(a, d);
  const B: Block[] = [];
  B.push(h("h1", "Reporte jurídico de revisión preventiva"));
  B.push(kv("Documento", a.documentName), kv("Identificador de revisión", a.id), kv("Fecha de análisis", a.createdAt), kv("SHA-256 del original", a.sha256));
  B.push(kv("Tipo detectado", a.classification.type), kv("Jurisdicción (indicio)", a.classification.jurisdiction));
  B.push(kv("Modo de análisis", a.mode === "deterministic" ? "Determinista (sin modelo generativo)" : a.mode === "local-private" ? `Local privado (${a.ai?.model ?? "modelo local"})` : `Híbrido (${a.ai?.model ?? "proveedor externo autorizado"})`));
  if (a.ai?.fallbackReason) B.push(kv("Aviso de modo", a.ai.fallbackReason));

  B.push(h("h2", "1. Resumen ejecutivo"));
  const by = (s: string) => a.findings.filter((f) => f.severity === s).length;
  B.push(p(`Se registraron ${a.findings.length} hallazgos (${by("critical")} críticos, ${by("high")} altos, ${by("medium")} medios, ${by("low")} bajos). Índice orientativo de riesgo: ${a.risk.index}/100. Este índice es una orientación y no una probabilidad jurídica.`));
  B.push(p(`Correcciones propuestas: ${a.findings.filter((f) => f.correction).length}. Aceptadas por una persona y aplicadas: ${applied.length}. Omitidas: ${skipped.length}.`));

  B.push(h("h2", "2. Hallazgos"));
  a.findings.forEach((f, i) => {
    B.push(h("h3", `${i + 1}. [${SEV[f.severity] ?? f.severity}] ${f.type} - ${f.agent.toUpperCase()}`));
    B.push(kv("Ubicación", `página ${f.page}`), kv("Fragmento original", `«${f.excerpt}»`), kv("Clasificación", CAT[f.category] ?? f.category));
    B.push(kv("Explicación", f.explanation), kv("Estado de verificación", `${VERIF[f.verification] ?? f.verification} (método: ${f.method}; incertidumbre: ${f.uncertainty})`));
    if (f.referenceStatus) B.push(kv("Estado de la referencia legal", f.referenceStatus));
    if (f.dissent) B.push(kv("Posición discrepante conservada", f.dissent));
    if (f.redTeamNote) B.push(kv("Red Team", f.redTeamNote));
    B.push(kv("Validación humana", approvalOf(f, d)));
  });

  B.push(h("h2", "3. Evidencias oficiales consultadas"));
  const official = a.findings.flatMap((f) => f.evidence.filter((e) => e.kind === "official-source"));
  const seen = new Set<string>();
  const uniq = official.filter((e) => { const k = (e.id ?? "") + e.url; if (seen.has(k)) return false; seen.add(k); return true; });
  if (!uniq.length) B.push(p("No se consultaron fuentes oficiales en este análisis (modo sin HELIOS). Las citas legales del documento quedan sin verificar.", false, true));
  for (const e of uniq) {
    B.push(li(`${e.title ?? "Fuente"} - ${e.authority ?? ""}; artículo ${e.article ?? "s/d"}; publicada ${e.publishedOn ?? "s/d"}; consultada ${e.retrievedAt?.slice(0, 10) ?? "s/d"}; vigencia: ${e.vigencia ?? "s/d"}; URL ${e.url}; hash ${e.contentSha256?.slice(0, 16) ?? "s/d"}.`));
  }

  B.push(h("h2", "4. Correcciones propuestas y aceptadas"));
  const withC = a.findings.filter((f) => f.correction);
  if (!withC.length) B.push(p("No hay correcciones propuestas."));
  for (const f of withC) {
    const c = f.correction!;
    const dec = approvalOf(f, d);
    B.push(li(`[${dec === "accepted" ? "ACEPTADA" : dec === "rejected" ? "RECHAZADA" : "PENDIENTE"}] «${c.original}» → «${d[f.id]?.editedText ?? c.proposed}» (${c.substantive ? "sustantiva" : "no sustantiva"}${c.placeholder ? ", marcador a completar" : ""}). Justificación: ${c.rationale}`));
  }
  for (const s of skipped) B.push(li(`No aplicada (${s.findingId}): ${s.reason}`));

  B.push(h("h2", "5. Agentes participantes"));
  for (const r of a.runs) B.push(li(`${r.agent.toUpperCase()} - ${r.status}; método ${r.method}; ${r.findings} hallazgos; ${r.durationMs} ms${r.error ? `; ${r.error}` : ""}`));

  B.push(h("h2", "6. Limitaciones"));
  for (const t of [
    "Las fechas detectadas son lecturas del texto, no plazos jurídicos verificados.",
    "La verificación de citas se basa en el texto vigente consultado en la fuente oficial indicada; la vigencia en la fecha del documento puede no estar determinada.",
    "La correspondencia entre una cláusula y un artículo es léxica y orientativa.",
    "Los hallazgos generados por un modelo son hipótesis (requieren revisión humana).",
    "No se evalúa la autenticidad de firmas ni la capacidad de las partes.",
  ]) B.push(li(t));
  B.push(h("h2", "7. Aviso de revisión profesional"), p(REVIEW_NOTICE, false, true));
  return B;
}

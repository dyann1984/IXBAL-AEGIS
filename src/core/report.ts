import { applyCorrections, approvalOf, type DecisionMap } from "./corrections";
import type { Analysis } from "./types";

/** Traceability report (Markdown): original → finding → evidence → correction → human validation. */
export function buildReport(a: Analysis, decisions: DecisionMap): string {
  const { applied, skipped } = applyCorrections(a, decisions);
  const L: string[] = [];
  L.push(`# Reporte de trazabilidad — IXBAL AEGIS`, "");
  L.push("> Análisis preventivo automatizado. No sustituye a un profesional del derecho ni garantiza resultados judiciales.", "");
  L.push(`- Documento: ${a.documentName}`, `- SHA-256 del original: \`${a.sha256}\``, `- Tamaño: ${a.sizeBytes} bytes`, `- Tipo detectado: ${a.classification.type}`, `- Jurisdicción (indicio): ${a.classification.jurisdiction}`);
  L.push(`- Fecha de análisis: ${a.createdAt}`, `- Modo: ${a.mode} (reglas deterministas; sin modelos de IA en esta versión)`, `- Duración total: ${a.totalMs} ms`, "");
  L.push(`## Índice orientativo de riesgo: ${a.risk.index}/100`, "", a.risk.methodology, "");
  L.push("## Agentes", "", "| Agente | Estado | Método | ms | Hallazgos | Intentos |", "|---|---|---|---|---|---|");
  for (const r of a.runs) L.push(`| ${r.agent} | ${r.status}${r.error ? ` (${r.error})` : ""} | ${r.method} | ${r.durationMs} | ${r.findings} | ${r.attempts} |`);
  L.push("", `## Hallazgos (${a.findings.length})`, "");
  a.findings.forEach((f, i) => {
    L.push(`### ${i + 1}. [${f.severity.toUpperCase()}] ${f.type} — ${f.agent}`);
    L.push(`- Ubicación: página ${f.page}, caracteres ${f.start}–${f.end}, fragmento ${f.fragmentId}`);
    L.push(`- Fragmento original: «${f.excerpt}»`, `- Explicación: ${f.explanation}`);
    L.push(`- Verificación: ${f.verification} · Método: ${f.method} · Incertidumbre: ${f.uncertainty} (${f.uncertaintyNote})`);
    if (f.redTeamNote) L.push(`- Red Team: ${f.redTeamNote}`);
    for (const e of f.evidence) L.push(`- Evidencia (${e.kind}, ${e.status}): «${e.excerpt}» — ${e.location ?? "s/ubicación"}`);
    if (f.correction) L.push(`- Corrección propuesta: «${f.correction.original}» → «${f.correction.proposed}» (${f.correction.substantive ? "sustantiva" : "no sustantiva"}${f.correction.placeholder ? ", marcador a completar" : ""}). Justificación: ${f.correction.rationale}`);
    L.push(`- Validación humana: ${approvalOf(f, decisions)}${requiresReview(f) ? " · requiere revisión de un profesional" : ""}`, "");
  });
  L.push("## Correcciones aplicadas a la versión corregida", "");
  if (!applied.length) L.push("Ninguna (el documento original no ha sido modificado).");
  for (const c of applied) L.push(`- p.${c.page}: «${c.from}» → «${c.to}»${c.edited ? " (editada por la persona usuaria)" : ""}`);
  if (skipped.length) { L.push("", "Omitidas:"); for (const s of skipped) L.push(`- ${s.findingId}: ${s.reason}`); }
  L.push("", "## Cronología extraída", "");
  if (!a.timeline.length) L.push("Sin fechas detectadas.");
  for (const t of a.timeline) L.push(`- ${t.iso} — «${t.raw}» (${t.role}, p.${t.page})`);
  L.push("", "Los plazos y fechas son extraídos del texto; no se calcularon plazos jurídicos definitivos.");
  return L.join("\n");
}

const requiresReview = (f: Analysis["findings"][number]) => f.requiresHumanReview || f.verification !== "VERIFIED";

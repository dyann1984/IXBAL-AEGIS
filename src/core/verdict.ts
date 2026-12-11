import type { Analysis } from "./types";

export type Verdict = { id: "clean" | "review" | "high-risk" | "insufficient"; label: string; tone: "ok" | "warn" | "risk" | "info"; note: string };

/**
 * Antivirus-style classification of an analysis. It NEVER says a document is legally safe:
 * "no findings" only means these agents detected nothing.
 */
export function verdictOf(a: Pick<Analysis, "findings" | "references">): Verdict {
  const f = a.findings;
  const hasHigh = f.some((x) => (x.severity === "high" || x.severity === "critical") && x.approval !== "rejected");
  const unverifiedRefs = (a.references ?? []).some((r) => r.status === "pending" || r.status === "not-found" || r.verification === "NEEDS_REVIEW");
  if (hasHigh) return { id: "high-risk", label: "Riesgos importantes detectados", tone: "risk", note: "Hay hallazgos de severidad alta o crítica que requieren revisión humana." };
  if (f.length) return { id: "review", label: "Requiere revisión", tone: "warn", note: "Hay hallazgos pendientes de decisión humana." };
  if (unverifiedRefs) return { id: "insufficient", label: "Evidencia insuficiente", tone: "info", note: "Hay referencias legales que no pudieron verificarse." };
  return { id: "clean", label: "Documento sin hallazgos detectados", tone: "ok", note: "Los agentes no detectaron hallazgos. Esto no garantiza que el documento sea jurídicamente seguro." };
}
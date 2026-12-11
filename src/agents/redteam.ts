import type { Finding, ParsedDocument } from "@/core/types";

/**
 * RED TEAM — independent audit of other agents' output. It can downgrade or reject findings
 * but never creates new claims about the document.
 */
export function redTeam(findings: Finding[], doc: ParsedDocument): Finding[] {
  const pages = new Map(doc.pages.map((p) => [p.number, p.text]));
  return findings.map((f) => {
    const notes: string[] = [];
    let verification = f.verification;
    let correction = f.correction;
    let requiresHumanReview = f.requiresHumanReview;

    // 1) Grounding: the quoted excerpt must really exist at the stated location.
    const page = pages.get(f.page) ?? "";
    if (page.slice(f.start, f.end) !== f.excerpt || !f.excerpt) {
      verification = "REJECTED";
      notes.push("El fragmento citado no coincide con el texto en la ubicación indicada (posible alucinación).");
    }
    // 2) A claim without any evidence cannot stay verified.
    if (verification === "VERIFIED" && f.evidence.length === 0) {
      verification = "UNSUPPORTED";
      notes.push("Hallazgo sin evidencia.");
    }
    // 3) Legal claims need an official source to be VERIFIED.
    if (f.type === "legal-citation" && verification === "VERIFIED" && !f.evidence.some((e) => e.kind === "official-source" && e.status === "VERIFIED")) {
      verification = "NEEDS_REVIEW";
      notes.push("Cita legal sin fuente oficial verificada: se degrada a revisión humana.");
    }
    // 4) Corrections presented as non-substantive must not change digits (amounts, dates, numbering).
    if (correction && !correction.substantive) {
      const digits = (s: string) => (s.match(/\d+/g) ?? []).join(",");
      if (digits(correction.original) !== digits(correction.proposed)) {
        correction = { ...correction, substantive: true };
        notes.push("La corrección altera cifras: se reclasificó como sustantiva.");
      }
    }
    // 5) Correction must actually replace the quoted text.
    if (correction && page.slice(correction.replaceStart, correction.replaceEnd) !== correction.original) {
      correction = null;
      notes.push("Corrección descartada: no corresponde al texto original.");
    }
    // 6) Overconfidence: critical/high severity with high uncertainty must be reviewed by a human.
    if ((f.severity === "critical" || f.severity === "high") && f.uncertainty === "high") requiresHumanReview = true;

    return {
      ...f,
      verification,
      correction,
      requiresHumanReview,
      redTeamNote: notes.length ? notes.join(" ") : "Auditoría Red Team: sin objeciones (fragmento y ubicación verificados).",
    };
  });
}

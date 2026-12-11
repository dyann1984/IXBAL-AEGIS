import { createHash } from "node:crypto";
import { makeFinding } from "@/agents/base";
import { extractDates, extractLegalRefs } from "@/core/patterns";
import type { Finding, ParsedDocument } from "@/core/types";
import { detectJurisdiction } from "@/agents/kin";
import { verifyReference, type RefVerdict, type Sources } from "./engine";

export type ReferenceRecord = {
  law: string; article: string; page: number; fragmentId: string; start: number; end: number;
  status: RefVerdict["status"]; verification: RefVerdict["verification"]; summary: string; notes: string[];
  evidence: RefVerdict["evidence"]; sourceError?: string;
};

/** KIN with HELIOS: verifies each cited article against the official text. Search failure ≠ non-existence. */
export async function kinVerify(doc: ParsedDocument, src: Sources): Promise<{ findings: Finding[]; references: ReferenceRecord[]; sourceErrors: string[] }> {
  const text = doc.pages.map((p) => p.text).join("\n");
  const jur = detectJurisdiction(text).jurisdiction;
  const dates = extractDates(text).map((d) => d.iso);
  const findings: Finding[] = [];
  const references: ReferenceRecord[] = [];
  const sourceErrors = new Set<string>();
  const seen = new Set<string>();
  for (const f of doc.fragments) {
    for (const r of extractLegalRefs(f.text)) {
      const key = `${f.id}|${r.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const v = await verifyReference({ law: r.law, article: r.article }, { jurisdictionHint: jur, documentDates: dates, clause: f.text }, src);
      if (v.sourceError) sourceErrors.add(v.sourceError);
      references.push({ law: r.law, article: r.article, page: f.page, fragmentId: f.id, start: f.start + r.index, end: f.start + r.end, status: v.status, verification: v.verification, summary: v.summary, notes: v.notes, evidence: v.evidence, sourceError: v.sourceError });
      if (v.status === "supported") continue;
      const sev = v.status === "confirmed-nonexistent" ? "high" : v.status === "not-found" ? "high" : "medium";
      findings.push(makeFinding("kin", f, r.index, r.end, {
        type: "legal-citation",
        severity: sev,
        referenceStatus: v.status,
        verification: v.status === "confirmed-nonexistent" ? "VERIFIED" : v.verification,
        category: v.status === "confirmed-nonexistent" ? "verifiable-fact" : v.status === "not-found" ? "hypothesis" : "insufficient-info",
        explanation: v.summary + (v.notes.length ? " " + v.notes.join(" ") : ""),
        evidence: [
          { kind: "document-text", excerpt: f.text.slice(r.index, r.end), location: `página ${f.page}, fragmento ${f.id}`, status: "VERIFIED" },
          ...v.evidence,
        ],
        correction: null,
        uncertainty: v.uncertainty,
        uncertaintyNote: v.status === "confirmed-nonexistent"
          ? "Comprobado contra el texto oficial recuperado (hash registrado); la fuente pudo cambiar después."
          : "Una búsqueda sin resultado no demuestra inexistencia; revisión humana requerida.",
        requiresHumanReview: v.status !== "confirmed-nonexistent",
      }));
    }
  }
  return { findings, references, sourceErrors: [...sourceErrors] };
}

export const refKey = (r: { law: string; article: string }) => createHash("sha1").update(`${r.law}|${r.article}`).digest("hex").slice(0, 8);

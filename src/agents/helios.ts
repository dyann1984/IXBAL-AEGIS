import type { Evidence, Finding } from "@/core/types";

const STOP = new Set(["de", "la", "el", "los", "las", "y", "o", "en", "del", "que", "se", "a", "por", "con", "para", "un", "una"]);
export const tokenize = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t));

/**
 * Lexical retrieval (BM25) over an in-memory corpus. Infrastructure for MISSION 003:
 * the semantic half of hybrid retrieval and the official-source corpus are not built yet.
 */
export class LexicalIndex {
  private docs: { id: string; tokens: string[]; tf: Map<string, number> }[] = [];
  private df = new Map<string, number>();
  add(id: string, text: string) {
    const tokens = tokenize(text);
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    this.docs.push({ id, tokens, tf });
  }
  search(query: string, k = 5): { id: string; score: number }[] {
    const N = this.docs.length || 1;
    const avg = this.docs.reduce((s, d) => s + d.tokens.length, 0) / N || 1;
    const q = tokenize(query);
    return this.docs
      .map((d) => {
        let score = 0;
        for (const t of q) {
          const f = d.tf.get(t) ?? 0;
          if (!f) continue;
          const idf = Math.log(1 + (N - (this.df.get(t) ?? 0) + 0.5) / ((this.df.get(t) ?? 0) + 0.5));
          score += (idf * f * 2.2) / (f + 1.2 * (0.25 + 0.75 * (d.tokens.length / avg)));
        }
        return { id: d.id, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, k);
  }
}

/** Does the evidence really support the claim? Overlap of content tokens, abstaining when there is none. */
export function verifyClaim(
  claim: string,
  evidence: Evidence[],
): { status: "VERIFIED" | "UNSUPPORTED" | "NEEDS_REVIEW" | "CONFLICT"; reason: string } {
  const official = evidence.filter((e) => e.kind === "official-source" && e.status === "VERIFIED");
  if (evidence.length === 0) return { status: "NEEDS_REVIEW", reason: "Sin evidencia: HELIOS se abstiene." };
  if (evidence.some((e) => e.status === "CONFLICT")) return { status: "CONFLICT", reason: "Las fuentes se contradicen." };
  if (official.length === 0)
    return { status: "NEEDS_REVIEW", reason: "No hay fuente oficial verificada; una cita por sí sola no valida la afirmación." };
  const c = new Set(tokenize(claim));
  const best = Math.max(...official.map((e) => {
    const t = tokenize(e.excerpt);
    return t.length ? t.filter((x) => c.has(x)).length / Math.max(1, c.size) : 0;
  }));
  return best >= 0.5
    ? { status: "VERIFIED", reason: "La evidencia oficial respalda la afirmación." }
    : { status: "UNSUPPORTED", reason: "La fuente citada no respalda la afirmación." };
}

/** HELIOS stage: legal-citation findings can only stay VERIFIED if an official source supports them. */
export function applyHelios(findings: Finding[]): Finding[] {
  return findings.map((f) => {
    if (f.type !== "legal-citation" || f.referenceStatus) return f; // HELIOS-verified findings already carry their own status
    const v = verifyClaim(f.explanation, f.evidence);
    // Keep KIN's stronger UNSUPPORTED (no recognised instrument) rather than softening it.
    const status = f.verification === "UNSUPPORTED" ? "UNSUPPORTED" : v.status;
    return { ...f, verification: status, requiresHumanReview: status !== "VERIFIED" };
  });
}

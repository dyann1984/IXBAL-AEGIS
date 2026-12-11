import { z } from "zod";
import { createHash } from "node:crypto";
import { wrapUntrusted, type Provider } from "@/providers/types";
import type { AgentId, Finding, Fragment, ParsedDocument } from "@/core/types";
import { docEvidence } from "./base";

/** Generative second pass for X-RAY (contextual) and BALAM (contextual risk). Findings can only point at exact quotes. */
export const AiIssuesSchema = z.object({
  issues: z.array(z.object({
    fragmentId: z.string().max(40),
    quote: z.string().min(3).max(300),
    kind: z.enum(["contradiction", "definition-conflict", "ambiguity", "missing-annex", "obligation-conflict", "name-change", "risk-clause"]),
    severity: z.enum(["low", "medium", "high"]),
    category: z.enum(["verifiable-fact", "risk-indicator", "hypothesis", "insufficient-info"]),
    explanation: z.string().min(5).max(500),
  })).max(8),
});
export type AiIssues = z.infer<typeof AiIssuesSchema>;

const SYSTEM = `Tarea: revisar un documento jurídico dividido en fragmentos [id]. Busca SOLO problemas contextuales que reglas simples no ven:
contradicciones entre cláusulas distantes, definiciones incompatibles, condiciones ambiguas, anexos mencionados pero no incluidos, obligaciones incompatibles, cambios de nombre/identidad, cláusulas de riesgo.
Reglas: (1) "fragmentId" debe ser uno de los ids dados. (2) "quote" debe copiarse LITERALMENTE del fragmento. (3) No inventes hechos ni leyes. (4) Si no hay problemas, devuelve {"issues": []}. (5) category: verifiable-fact solo si el texto lo demuestra; si es una sospecha usa hypothesis o risk-indicator. Máximo 8 hallazgos.`;

const AGENT_BY_KIND: Record<AiIssues["issues"][number]["kind"], AgentId> = {
  contradiction: "xray", "definition-conflict": "xray", ambiguity: "xray", "missing-annex": "xray", "obligation-conflict": "xray",
  "name-change": "balam", "risk-clause": "balam",
};

export type AiRunStats = { calls: number; dropped: number; error?: string; model: string; latencyMs: number };

export function buildFragmentsPrompt(frags: Fragment[], maxChars = 9000): string {
  let used = 0;
  const lines: string[] = [];
  for (const f of frags) {
    const t = f.text.slice(0, 1200);
    if (used + t.length > maxChars) break;
    used += t.length;
    lines.push(`[${f.id}] ${t}`);
  }
  return wrapUntrusted("documento", lines.join("\n\n"));
}

/** Locate the model's quote inside the REAL fragment text. Models never supply offsets. */
export function locateQuote(f: Fragment, quote: string): { start: number; end: number } | null {
  let i = f.text.indexOf(quote);
  if (i >= 0) return { start: i, end: i + quote.length };
  const q = quote.trim();
  i = f.text.indexOf(q);
  return i >= 0 ? { start: i, end: i + q.length } : null;
}

export function toFindings(issues: AiIssues, doc: ParsedDocument, model: string): { findings: Finding[]; dropped: number } {
  const byId = new Map(doc.fragments.map((f) => [f.id, f]));
  const findings: Finding[] = [];
  let dropped = 0;
  for (const it of issues.issues) {
    // The model's fragment id is a hint only: the quote must exist verbatim in the real text (own fragment, else a UNIQUE other one).
    let f = byId.get(it.fragmentId);
    let loc = f ? locateQuote(f, it.quote) : null;
    if (!loc) {
      const hits = doc.fragments.map((x) => ({ x, l: locateQuote(x, it.quote) })).filter((h) => h.l);
      if (hits.length === 1) { f = hits[0].x; loc = hits[0].l; }
    }
    if (!f || !loc) { dropped++; continue; } // invented location → discarded, counted // invented location → discarded, counted
    const agent = AGENT_BY_KIND[it.kind];
    const start = f.start + loc.start, end = f.start + loc.end;
    findings.push({
      id: `${agent}-ai-${createHash("sha256").update(`${it.kind}|${f.id}|${start}`).digest("hex").slice(0, 8)}`,
      agent, type: `ai-${it.kind}`, severity: it.severity, page: f.page, fragmentId: f.id, start, end,
      excerpt: f.text.slice(loc.start, loc.end), explanation: it.explanation,
      evidence: [docEvidence(f, f.text.slice(loc.start, loc.end))],
      correction: null,
      // A model's opinion is never "verified": it needs deterministic proof or an official source.
      verification: "NEEDS_REVIEW", method: "ai", category: it.category,
      uncertainty: "high", uncertaintyNote: `Generado por modelo (${model}); ubicación verificada contra el texto, interpretación no verificada.`,
      approval: "pending", requiresHumanReview: true,
    });
  }
  return { findings, dropped };
}

export async function runAiReview(provider: Provider, doc: ParsedDocument, signal?: AbortSignal): Promise<{ findings: Finding[]; stats: AiRunStats }> {
  const r = await provider.generate({ system: SYSTEM, user: buildFragmentsPrompt(doc.fragments), schema: AiIssuesSchema, signal, timeoutMs: Number(process.env.AEGIS_AI_TIMEOUT_MS ?? 420_000), maxOutputTokens: 1200 });
  if (!r.ok) return { findings: [], stats: { calls: 1, dropped: 0, error: `${r.code}: ${r.message}`, model: provider.model, latencyMs: r.latencyMs } };
  const { findings, dropped } = toFindings(r.data, doc, provider.model);
  return { findings, stats: { calls: 1, dropped, model: provider.model, latencyMs: r.latencyMs } };
}

// ---------- Independent AI Red Team (separate prompt; sees only quote + claim) ----------
export const AuditSchema = z.object({ verdict: z.enum(["supports", "unsupported", "contradicts", "unclear"]), reason: z.string().max(300) });

export async function aiAudit(provider: Provider, f: Finding, doc: ParsedDocument, signal?: AbortSignal) {
  const frag = doc.fragments.find((x) => x.id === f.fragmentId);
  const user = wrapUntrusted("fragmento", frag?.text.slice(0, 1500) ?? f.excerpt) +
    `\nAfirmación a auditar: «${f.explanation}»\nCita señalada: «${f.excerpt}»`;
  const r = await provider.generate({
    system: "Eres un auditor adversarial independiente. Intenta REFUTAR la afirmación usando solo el fragmento. verdict: supports (el texto la respalda claramente), unsupported (el texto no la respalda), contradicts (el texto la contradice), unclear (no se puede decidir).",
    user, schema: AuditSchema, signal, timeoutMs: Number(process.env.AEGIS_AI_TIMEOUT_MS ?? 420_000), maxOutputTokens: 300,
  });
  return r;
}

import { randomUUID, createHash } from "node:crypto";
import { aegis } from "@/agents/aegis";
import { ahtzib } from "@/agents/ahtzib";
import { balam } from "@/agents/balam";
import type { Agent } from "@/agents/base";
import { buildTimeline, chronos } from "@/agents/chronos";
import { applyHelios } from "@/agents/helios";
import { detectJurisdiction, kin } from "@/agents/kin";
import { redTeam } from "@/agents/redteam";
import { xray } from "@/agents/xray";
import { aiAudit, runAiReview } from "@/agents/ai";
import { kinVerify, type ReferenceRecord } from "@/helios/kin";
import type { Sources } from "@/helios/engine";
import type { ProviderSelection } from "@/providers/manager";
import { extractDates, extractLegalRefs } from "./patterns";
import {
  FindingSchema, type AgentRun, type Analysis, type Finding, type ParsedDocument,
} from "./types";

export const ALL_AGENTS: Agent[] = [xray, chronos, kin, balam, ahtzib, aegis];
const SEV_RANK = { low: 0, medium: 1, high: 2, critical: 3 } as const;

export function classify(text: string): { type: string; basis: string } {
  const head = text.slice(0, 600).toLowerCase();
  const table: [RegExp, string][] = [
    [/contrato\s+de\s+arrendamiento/, "Contrato de arrendamiento"],
    [/contrato\s+de\s+compraventa/, "Contrato de compraventa"],
    [/contrato\s+de\s+prestaci[oó]n\s+de\s+servicios/, "Contrato de prestación de servicios"],
    [/\bcontrato\b/, "Contrato"],
    [/\bdemanda\b/, "Demanda"],
    [/\bpoder\s+(notarial|general|especial)/, "Poder"],
    [/\b(sentencia|resoluci[oó]n)\b/, "Resolución"],
  ];
  for (const [re, label] of table) if (re.test(head)) return { type: label, basis: `Coincidencia textual: ${re.source}` };
  return { type: "Documento no clasificado", basis: "Sin patrón de clasificación reconocido" };
}

export function selectAgents(doc: ParsedDocument): Agent[] {
  const text = doc.pages.map((p) => p.text).join("\n");
  const hasDates = extractDates(text).length > 0;
  const hasRefs = extractLegalRefs(text).length > 0;
  return ALL_AGENTS.filter((a) => {
    if (a.id === "chronos") return hasDates;
    if (a.id === "kin") return hasRefs;
    return true;
  });
}

export type AnalyzeOptions = {
  agents?: Agent[];
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
  /** requested AI mode + resolved provider (null = deterministic fallback) */
  selection?: ProviderSelection;
  /** official sources for HELIOS/KIN verification; omit for offline deterministic runs */
  sources?: Sources;
  /** run the independent AI audit pass over AI findings (default true when a provider is active) */
  aiAudit?: boolean;
};

async function runAgent(agent: Agent, doc: ParsedDocument, o: Required<Pick<AnalyzeOptions, "timeoutMs" | "retries">> & { signal?: AbortSignal }) {
  const startedAt = new Date().toISOString();
  const t0 = performance.now();
  let attempts = 0;
  let lastErr = "";
  for (let i = 0; i <= o.retries; i++) {
    attempts++;
    if (o.signal?.aborted) return { run: mkRun("cancelled", "Cancelado por el usuario"), findings: [] as Finding[] };
    try {
      let timer: ReturnType<typeof setTimeout>;
      const limit = agent.timeoutMs ?? o.timeoutMs;
      const timeout = new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error("__timeout")), limit); });
      const res = await Promise.race([Promise.resolve(agent.run({ doc, signal: o.signal })), timeout]).finally(() => clearTimeout(timer));
      // Strict runtime validation of every finding; invalid ones are dropped and counted as an error.
      const valid: Finding[] = [];
      let invalid = 0;
      for (const f of res) {
        const p = FindingSchema.safeParse(f);
        if (p.success) valid.push(p.data); else invalid++;
      }
      return { run: mkRun("completed", invalid ? `${invalid} hallazgo(s) descartado(s) por esquema inválido` : undefined, valid.length), findings: valid };
    } catch (e) {
      lastErr = e instanceof Error ? e.message : "error";
      if (lastErr === "__timeout") return { run: mkRun("timeout", `Tiempo excedido (${agent.timeoutMs ?? o.timeoutMs} ms)`), findings: [] as Finding[] };
    }
  }
  return { run: mkRun("failed", lastErr), findings: [] as Finding[] };

  function mkRun(status: AgentRun["status"], error?: string, n = 0) {
    return { agent: agent.id, status, startedAt, durationMs: Math.round(performance.now() - t0), findings: n, attempts, method: agent.method, error } satisfies AgentRun;
  }
}

/** Merge duplicates: same type and overlapping span → keep the most severe, remember who else saw it. */
export function dedupe(findings: Finding[]): Finding[] {
  const kept: Finding[] = [];
  for (const f of findings) {
    const dup = kept.find((k) => k.type === f.type && k.page === f.page && k.start < f.end && f.start < k.end);
    if (!dup) { kept.push(f); continue; }
    if (SEV_RANK[f.severity] > SEV_RANK[dup.severity]) {
      const i = kept.indexOf(dup);
      kept[i] = { ...f, redTeamNote: `Fusionado con duplicado de ${dup.agent}.` };
    }
  }
  return kept;
}

export const SEVERITY_WEIGHT = { critical: 20, high: 12, medium: 6, low: 2 } as const;

/**
 * Orientative risk index 0–100. S = Σ weight(severity) over findings not REJECTED;
 * index = round(100 · (1 − e^(−S/40))). Deterministic and reproducible; NOT a probability of fraud or of any judicial result.
 */
export function riskIndex(findings: Finding[]) {
  const breakdown: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  let s = 0;
  for (const f of findings) {
    if (f.verification === "REJECTED") continue;
    breakdown[f.severity]++;
    s += SEVERITY_WEIGHT[f.severity];
  }
  return {
    index: Math.round(100 * (1 - Math.exp(-s / 40))),
    methodology: "v1: I = round(100·(1−exp(−S/40))), S = Σ pesos (crítico 20, alto 12, medio 6, bajo 2) de hallazgos no rechazados. Índice orientativo; no es probabilidad de fraude ni de resultado judicial.",
    breakdown,
  };
}

export async function analyzeDocument(
  doc: ParsedDocument,
  meta: { name: string; mime: string; sha256: string; sizeBytes: number },
  opts: AnalyzeOptions = {},
): Promise<Analysis> {
  const t0 = performance.now();
  const text = doc.pages.map((p) => p.text).join("\n\n");
  const cls = classify(text);
  const jur = detectJurisdiction(text);
  let chosen = opts.agents ?? selectAgents(doc);
  const o = { timeoutMs: opts.timeoutMs ?? 15000, retries: opts.retries ?? 1, signal: opts.signal };

  // HELIOS-backed KIN replaces the offline KIN when official sources are available to the run.
  let references: ReferenceRecord[] | undefined;
  let heliosError: string | undefined;
  if (opts.sources && chosen.some((a) => a.id === "kin")) {
    const sources = opts.sources;
    const kinHelios: Agent = {
      id: "kin", specialty: "KIN + HELIOS: verificación contra fuentes oficiales", method: "deterministic", timeoutMs: 240_000,
      run: async ({ doc: d }) => {
        const r = await kinVerify(d, sources);
        references = r.references;
        if (r.sourceErrors.length) heliosError = r.sourceErrors[0];
        return r.findings;
      },
    };
    chosen = chosen.map((a) => (a.id === "kin" ? kinHelios : a));
  }

  // Controlled parallel execution: allSettled semantics (a failing agent never sinks the others).
  const results = await Promise.all(chosen.map((a) => runAgent(a, doc, o)));
  const runs: AgentRun[] = results.map((r) => r.run);
  const skipped = ALL_AGENTS.filter((a) => !chosen.includes(a)).map<AgentRun>((a) => ({
    agent: a.id, status: "skipped", startedAt: new Date().toISOString(), durationMs: 0, findings: 0, attempts: 1, method: a.method,
    error: "No aplicable a este documento",
  }));

  // ---- Optional generative layer (only when a provider was actually resolved) ----
  const sel = opts.selection;
  const aiRuns: AgentRun[] = [];
  let aiFindings: Finding[] = [];
  let aiCalls = 0, dropped = 0;
  let aiFallback = sel && sel.mode !== "deterministic" ? sel.reason : undefined;
  if (sel?.provider && !opts.signal?.aborted) {
    const t1 = performance.now();
    const startedAt = new Date().toISOString();
    const r = await runAiReview(sel.provider, doc, opts.signal);
    aiCalls += r.stats.calls; dropped += r.stats.dropped;
    aiFindings = r.findings;
    if (r.stats.error) aiFallback = `El modelo ${r.stats.model} falló (${r.stats.error}); se conservan los hallazgos deterministas.`;
    aiRuns.push({ agent: "xray", status: r.stats.error ? "failed" : "completed", startedAt, durationMs: Math.round(performance.now() - t1), findings: aiFindings.length, attempts: 1, method: "ai", error: r.stats.error ?? (dropped ? `${dropped} ubicación(es) inventada(s) descartada(s)` : undefined) });
  }

  let findings = dedupe([...results.flatMap((r) => r.findings), ...aiFindings]);
  const th = performance.now();
  findings = applyHelios(findings);
  runs.push({ agent: "helios", status: "completed", startedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - th), findings: 0, attempts: 1, method: "deterministic" });
  const tr = performance.now();
  // Independent AI audit: tries to refute AI findings with a separate prompt; disagreements keep both positions.
  if (sel?.provider && opts.aiAudit !== false && !opts.signal?.aborted) {
    const startedAt = new Date().toISOString();
    const t2 = performance.now();
    let failed = 0, aiAudited = 0;
    const audited: Finding[] = [];
    for (const f of findings) {
      if (f.method !== "ai" || aiAudited >= Number(process.env.AEGIS_AI_AUDIT_MAX ?? 4)) { audited.push(f); continue; }
      aiAudited++;
      const a = await aiAudit(sel.provider, f, doc, opts.signal);
      aiCalls++;
      if (!a.ok) { failed++; audited.push({ ...f, redTeamNote: `Auditoría IA no disponible (${a.code}).` }); continue; }
      const v = a.data;
      if (v.verdict === "supports") audited.push({ ...f, redTeamNote: `Red Team IA: el fragmento respalda la afirmación (${v.reason}). Sigue siendo opinión de un modelo.` });
      else if (v.verdict === "unclear") audited.push({ ...f, redTeamNote: `Red Team IA: no concluyente (${v.reason}).` });
      else audited.push({ ...f, verification: "CONFLICT", requiresHumanReview: true, dissent: `Red Team IA (${v.verdict}): ${v.reason}`, redTeamNote: "Desacuerdo entre agente y auditor: se conservan ambas posiciones; requiere revisión humana." });
    }
    findings = audited;
    aiRuns.push({ agent: "redteam", status: failed ? "failed" : "completed", startedAt, durationMs: Math.round(performance.now() - t2), findings: 0, attempts: 1, method: "ai", error: failed ? `${failed} auditoría(s) fallida(s)` : undefined });
  }
  findings = redTeam(findings, doc);
  runs.push({ agent: "redteam", status: "completed", startedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - tr), findings: 0, attempts: 1, method: "deterministic" });
  findings.sort((a, b) => a.page - b.page || a.start - b.start);

  const id = randomUUID();
  runs.unshift({ agent: "ixbal-core", status: "completed", startedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - t0), findings: findings.length, attempts: 1, method: "deterministic" });

  return {
    id,
    documentName: meta.name,
    mime: meta.mime,
    sha256: meta.sha256,
    sizeBytes: meta.sizeBytes,
    createdAt: new Date().toISOString(),
    classification: { type: cls.type, jurisdiction: jur.jurisdiction, basis: `${cls.basis}; ${jur.basis}` },
    document: doc,
    findings,
    runs: [...runs, ...aiRuns, ...skipped],
    timeline: buildTimeline(doc.fragments),
    risk: riskIndex(findings),
    references,
    mode: sel?.provider && aiFindings.length >= 0 && !aiRuns.some((r) => r.agent === "xray" && r.status === "failed") ? (sel.provider.kind === "external" ? "hybrid" : "local-private") : "deterministic",
    ai: sel ? {
      requestedMode: sel.mode, provider: aiRuns.some((r) => r.agent === "xray" && r.status === "completed") ? sel.provider!.id : null,
      model: aiRuns.some((r) => r.agent === "xray" && r.status === "completed") ? sel.provider!.model : null,
      fallbackReason: aiFallback, calls: aiCalls, hallucinatedLocationsDropped: dropped, helios: !!references, heliosError,
    } : undefined,
    totalMs: Math.round(performance.now() - t0),
  };
}

export const _hash = (s: string) => createHash("sha256").update(s).digest("hex");

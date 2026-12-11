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
      const timeout = new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error("__timeout")), o.timeoutMs); });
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
      if (lastErr === "__timeout") return { run: mkRun("timeout", `Tiempo excedido (${o.timeoutMs} ms)`), findings: [] as Finding[] };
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
  const chosen = opts.agents ?? selectAgents(doc);
  const o = { timeoutMs: opts.timeoutMs ?? 15000, retries: opts.retries ?? 1, signal: opts.signal };

  // Controlled parallel execution: allSettled semantics (a failing agent never sinks the others).
  const results = await Promise.all(chosen.map((a) => runAgent(a, doc, o)));
  const runs: AgentRun[] = results.map((r) => r.run);
  const skipped = ALL_AGENTS.filter((a) => !chosen.includes(a)).map<AgentRun>((a) => ({
    agent: a.id, status: "skipped", startedAt: new Date().toISOString(), durationMs: 0, findings: 0, attempts: 1, method: a.method,
    error: "No aplicable a este documento",
  }));

  let findings = dedupe(results.flatMap((r) => r.findings));
  const th = performance.now();
  findings = applyHelios(findings);
  runs.push({ agent: "helios", status: "completed", startedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - th), findings: 0, attempts: 1, method: "deterministic" });
  const tr = performance.now();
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
    runs: [...runs, ...skipped],
    timeline: buildTimeline(doc.fragments),
    risk: riskIndex(findings),
    mode: "deterministic",
    totalMs: Math.round(performance.now() - t0),
  };
}

export const _hash = (s: string) => createHash("sha256").update(s).digest("hex");

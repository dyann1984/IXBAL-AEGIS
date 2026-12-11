import { createHash } from "node:crypto";
import type { AgentId, Correction, Evidence, Finding, Fragment, ParsedDocument } from "@/core/types";

export type AgentInput = { doc: ParsedDocument; signal?: AbortSignal };

/** Every agent: pure function over the (untrusted) document, returns candidate findings. */
export type Agent = {
  id: AgentId;
  specialty: string;
  method: "deterministic" | "ai";
  timeoutMs?: number;
  run: (input: AgentInput) => Promise<Finding[]> | Finding[];
};

export function docEvidence(f: Fragment, excerpt: string): Evidence {
  return { kind: "document-text", excerpt, location: `página ${f.page}, fragmento ${f.id}`, status: "VERIFIED" };
}

export function makeFinding(
  agent: AgentId,
  f: Fragment,
  relStart: number,
  relEnd: number,
  p: {
    type: string;
    severity: Finding["severity"];
    explanation: string;
    verification?: Finding["verification"];
    evidence?: Evidence[];
    correction?: Omit<Correction, "replaceStart" | "replaceEnd" | "original"> | null;
    uncertainty?: Finding["uncertainty"];
    uncertaintyNote?: string;
    requiresHumanReview?: boolean;
    corrRange?: [number, number]; // relative to fragment
    category?: Finding["category"];
    referenceStatus?: Finding["referenceStatus"];
    changeKind?: Finding["changeKind"];
  },
): Finding {
  const start = f.start + relStart;
  const end = f.start + relEnd;
  const excerpt = f.text.slice(relStart, relEnd);
  let correction: Correction | null = null;
  if (p.correction) {
    const [cs, ce] = p.corrRange ?? [relStart, relEnd];
    correction = { ...p.correction, replaceStart: f.start + cs, replaceEnd: f.start + ce, original: f.text.slice(cs, ce) };
  }
  return {
    id: `${agent}-${createHash("sha256").update(`${p.type}|${f.id}|${start}|${end}`).digest("hex").slice(0, 8)}`,
    agent,
    type: p.type,
    severity: p.severity,
    page: f.page,
    fragmentId: f.id,
    start,
    end,
    excerpt,
    explanation: p.explanation,
    evidence: p.evidence ?? [docEvidence(f, excerpt)],
    correction,
    verification: p.verification ?? "VERIFIED",
    method: "deterministic",
    uncertainty: p.uncertainty ?? "low",
    uncertaintyNote: p.uncertaintyNote ?? "Regla determinista aplicada sobre el texto extraído; no depende de un modelo.",
    category: p.category ?? (agent === "balam" || agent === "aegis" ? "risk-indicator" : agent === "kin" ? "insufficient-info" : "verifiable-fact"),
    referenceStatus: p.referenceStatus,
    changeKind: p.changeKind,
    approval: "pending",
    requiresHumanReview: p.requiresHumanReview ?? false,
  };
}

export const fmtMoney = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2 });

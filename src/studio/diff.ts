import { applyCorrections, approvalOf, type DecisionMap } from "@/core/corrections";
import type { Analysis, Finding } from "@/core/types";

export type Seg = { type: "eq" | "add" | "del"; text: string };

/** Word-level diff (LCS). Falls back to a coarse single replace for very large inputs to stay responsive. */
export function wordDiff(a: string, b: string, maxTokens = 3000): Seg[] {
  if (a === b) return a ? [{ type: "eq", text: a }] : [];
  const ta = a.split(/(\s+)/).filter((x) => x !== ""), tb = b.split(/(\s+)/).filter((x) => x !== "");
  if (ta.length > maxTokens || tb.length > maxTokens) return [{ type: "del", text: a }, { type: "add", text: b }];
  const n = ta.length, m = tb.length;
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = ta[i] === tb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Seg[] = [];
  const push = (type: Seg["type"], text: string) => { const l = out[out.length - 1]; if (l && l.type === type) l.text += text; else out.push({ type, text }); };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (ta[i] === tb[j]) { push("eq", ta[i]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) push("del", ta[i++]);
    else push("add", tb[j++]);
  }
  while (i < n) push("del", ta[i++]);
  while (j < m) push("add", tb[j++]);
  return out;
}

export type LegalDiffItem = {
  findingId: string; agent: string; page: number; type: string;
  original: string; proposed: string; rationale: string; substantive: boolean; placeholder: boolean;
  evidence: { kind: string; excerpt: string; url?: string; location?: string }[];
  audit: { verification: string; redTeamNote?: string; dissent?: string };
  status: "pending" | "accepted" | "rejected"; segments: Seg[];
  /** substantive changes always need human approval; this is the UI/server gate */
  needsHumanApproval: boolean;
};

export function buildLegalDiff(a: Analysis, d: DecisionMap): LegalDiffItem[] {
  return a.findings.filter((f): f is Finding & { correction: NonNullable<Finding["correction"]> } => !!f.correction).map((f) => {
    const proposed = d[f.id]?.editedText ?? f.correction.proposed;
    return {
      findingId: f.id, agent: f.agent, page: f.page, type: f.type,
      original: f.correction.original, proposed, rationale: f.correction.rationale, substantive: f.correction.substantive, placeholder: !!f.correction.placeholder,
      evidence: f.evidence.map((e) => ({ kind: e.kind, excerpt: e.excerpt.slice(0, 300), url: e.url, location: e.location })),
      audit: { verification: f.verification, redTeamNote: f.redTeamNote, dissent: f.dissent },
      status: approvalOf(f, d), segments: wordDiff(f.correction.original, proposed),
      needsHumanApproval: f.correction.substantive || f.correction.placeholder || f.verification !== "VERIFIED",
    };
  });
}

/** Corrected text from ACCEPTED decisions only (reuses the audited M002 engine; original analysis is never mutated). */
export function correctedText(a: Analysis, d: DecisionMap) { return applyCorrections(a, d); }

/** Document-vs-document comparison for the Doc Studio "Comparar" action. */
export function compareDocs(a: string, b: string) {
  const segs = wordDiff(a, b);
  return { segments: segs, added: segs.filter((s) => s.type === "add").reduce((n, s) => n + s.text.split(/\s+/).filter(Boolean).length, 0), removed: segs.filter((s) => s.type === "del").reduce((n, s) => n + s.text.split(/\s+/).filter(Boolean).length, 0) };
}

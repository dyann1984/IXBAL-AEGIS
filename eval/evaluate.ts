import { analyzeDocument } from "../src/core/orchestrator";
import { parsedFromText } from "../src/core/extract";
import type { Analysis, Finding } from "../src/core/types";
import { CORPUS, type CorpusDoc } from "./corpus";

export type DocResult = {
  id: string;
  expected: number;
  detected: string[];
  missed: string[];
  falsePositives: { type: string; excerpt: string }[];
  truePositives: number;
  precision: number | null;
  recall: number | null;
  ms: number;
  analysis: Analysis;
};

export function match(findings: Finding[], doc: CorpusDoc, analysis: Analysis) {
  const frag = (id: string) => analysis.document.fragments.find((f) => f.id === id)?.text ?? "";
  const used = new Set<string>();
  const detected: string[] = [];
  const missed: string[] = [];
  for (const k of doc.key) {
    const hit = findings.find(
      (f) => !used.has(f.id) && k.types.includes(f.type) && (frag(f.fragmentId).includes(k.marker) || f.excerpt.includes(k.marker)),
    );
    if (hit) { used.add(hit.id); detected.push(k.id); } else missed.push(k.id);
  }
  const falsePositives = findings.filter((f) => !used.has(f.id) && f.verification !== "REJECTED").map((f) => ({ type: f.type, excerpt: f.excerpt }));
  return { detected, missed, falsePositives };
}

export async function evaluateDoc(doc: CorpusDoc): Promise<DocResult> {
  const parsed = parsedFromText(doc.text);
  const t0 = performance.now();
  const analysis = await analyzeDocument(parsed, { name: doc.id + ".txt", mime: "text/plain", sha256: "0".repeat(64), sizeBytes: doc.text.length });
  const ms = Math.round(performance.now() - t0);
  const { detected, missed, falsePositives } = match(analysis.findings, doc, analysis);
  const tp = detected.length;
  const total = analysis.findings.filter((f) => f.verification !== "REJECTED").length;
  return {
    id: doc.id, expected: doc.key.length, detected, missed, falsePositives, truePositives: tp,
    precision: total ? tp / total : null,
    recall: doc.key.length ? tp / doc.key.length : null,
    ms, analysis,
  };
}

export async function evaluateAll() {
  const results: DocResult[] = [];
  for (const d of CORPUS) results.push(await evaluateDoc(d));
  const tp = results.reduce((s, r) => s + r.truePositives, 0);
  const exp = results.reduce((s, r) => s + r.expected, 0);
  const fp = results.reduce((s, r) => s + r.falsePositives.length, 0);
  return {
    results,
    totals: { expected: exp, truePositives: tp, falsePositives: fp, precision: tp + fp ? tp / (tp + fp) : null, recall: exp ? tp / exp : null },
  };
}

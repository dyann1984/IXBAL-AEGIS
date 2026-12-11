import { parsedFromText } from "../src/core/extract";
import { analyzeDocument } from "../src/core/orchestrator";
import { officialSources } from "../src/helios/engine";
import { selectProvider } from "../src/providers/manager";
import type { Analysis, Finding } from "../src/core/types";
import type { GenDoc } from "./generator";

export type Arch = "A-deterministic" | "B-ollama" | "C-hybrid-helios-redteam";

export type DocScore = {
  id: string; category: string; split: string; expected: number; tp: number; fn: number; fp: number; fpLenient: number;
  missed: string[]; extra: { type: string; excerpt: string; verification: string; category: string; method: string }[];
  verifiedFalsePositives: number; locationOk: number; locationTotal: number; citationExpected: number; citationStatusOk: number; ms: number;
  mode: string; aiError?: string;
};

/** A key item is detected when a finding of an accepted type sits on the marker (strict). Location-only detection is reported separately. */
export function score(doc: GenDoc, a: Analysis, ms: number): DocScore {
  const frag = (id: string) => a.document.fragments.find((f) => f.id === id)?.text ?? "";
  const used = new Set<string>();
  const missed: string[] = [];
  let tp = 0, locationOk = 0, locationTotal = 0, citationExpected = 0, citationStatusOk = 0;
  for (const k of doc.key) {
    const onMarker = (f: Finding) => frag(f.fragmentId).includes(k.marker) || f.excerpt.includes(k.marker);
    const hit = a.findings.find((f) => !used.has(f.id) && f.verification !== "REJECTED" && k.types.includes(f.type) && onMarker(f));
    if (hit) { used.add(hit.id); tp++; } else missed.push(k.id);
    // location accuracy: does ANY finding of any type point exactly at the marker (excerpt inside the real fragment text)?
    const loc = a.findings.find((f) => onMarker(f));
    locationTotal++;
    if (loc && frag(loc.fragmentId).includes(loc.excerpt)) locationOk++;
    if (k.types.includes("legal-citation")) {
      const ref = doc.refs?.find((r) => k.marker === r.law || k.marker === r.article);
      if (ref) {
        citationExpected++;
        const got = a.references?.find((x) => x.law.toLowerCase().includes(ref.law.toLowerCase().slice(0, 12)));
        if (got?.status === ref.expect) citationStatusOk++;
      }
    }
  }
  const unmatched = a.findings.filter((f) => !used.has(f.id) && f.verification !== "REJECTED");
  // acceptable extras (declared in advance for ambiguous docs): only when explicitly downgraded to hypothesis
  const lenient = unmatched.filter((f) => !(doc.acceptable.includes(f.type) && f.category === "hypothesis"));
  return {
    id: doc.id, category: doc.category, split: doc.split, expected: doc.key.length, tp, fn: missed.length, fp: unmatched.length, fpLenient: lenient.length, missed,
    extra: unmatched.map((f) => ({ type: f.type, excerpt: f.excerpt.slice(0, 60), verification: f.verification, category: f.category, method: f.method })),
    verifiedFalsePositives: unmatched.filter((f) => f.verification === "VERIFIED").length,
    locationOk, locationTotal, citationExpected, citationStatusOk, ms, mode: a.mode, aiError: a.ai?.fallbackReason,
  };
}

export async function runArch(arch: Arch, docs: GenDoc[], onDoc?: (s: DocScore) => void): Promise<DocScore[]> {
  const out: DocScore[] = [];
  for (const d of docs) {
    const t0 = performance.now();
    const meta = { name: d.id + ".txt", mime: "text/plain" as const, sha256: "0".repeat(64), sizeBytes: d.text.length };
    const parsed = parsedFromText(d.text);
    let analysis: Analysis;
    if (arch === "A-deterministic") analysis = await analyzeDocument(parsed, meta);
    else {
      const selection = await selectProvider("local-private");
      analysis = await analyzeDocument(parsed, meta, arch === "B-ollama" ? { selection, aiAudit: false } : { selection, sources: officialSources(), aiAudit: true });
    }
    const s = score(d, analysis, Math.round(performance.now() - t0));
    out.push(s); onDoc?.(s);
  }
  return out;
}

const ratio = (a: number, b: number) => (b ? a / b : null);
export function aggregate(rows: DocScore[]) {
  const sum = (f: (r: DocScore) => number) => rows.reduce((s, r) => s + f(r), 0);
  const tp = sum((r) => r.tp), fn = sum((r) => r.fn), fp = sum((r) => r.fp), fpl = sum((r) => r.fpLenient);
  const p = ratio(tp, tp + fp), rec = ratio(tp, tp + fn);
  const f1 = p !== null && rec !== null && p + rec > 0 ? (2 * p * rec) / (p + rec) : null;
  const pl = ratio(tp, tp + fpl);
  const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
  const clean = rows.filter((r) => r.category === "clean" || r.category === "ambiguous");
  return {
    docs: rows.length, keys: tp + fn, tp, fn, fp, fpLenient: fpl,
    precision: p, recall: rec, f1, precisionLenient: pl,
    falsePositivesOnCleanOrAmbiguous: clean.reduce((s, r) => s + r.fpLenient, 0),
    verifiedFalsePositives: sum((r) => r.verifiedFalsePositives),
    locationAccuracy: ratio(sum((r) => r.locationOk), sum((r) => r.locationTotal)),
    citationStatusAccuracy: ratio(sum((r) => r.citationStatusOk), sum((r) => r.citationExpected)), citationKeys: sum((r) => r.citationExpected),
    medianMs: ms[Math.floor(ms.length / 2)] ?? null, maxMs: ms.at(-1) ?? null,
    fellBackToDeterministic: rows.filter((r) => r.mode === "deterministic").length,
  };
}

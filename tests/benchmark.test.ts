import { describe, expect, it } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { aggregate, runArch, type Arch, type DocScore } from "../eval/benchmark";
import { generateCorpus } from "../eval/generator";

// A runs always (fast, offline). B/C are opt-in and slow (local 4B model): AEGIS_BENCH=B|C, AEGIS_BENCH_N = number of docs (default 3).
const docs = generateCorpus();
function save(arch: string, rows: unknown, agg: unknown) {
  mkdirSync("eval/results", { recursive: true });
  writeFileSync(`eval/results/${arch}.json`, JSON.stringify({ at: new Date().toISOString(), aggregate: agg, rows }, null, 2));
}

describe("corpus generator", () => {
  it("is deterministic, has >=100 keyed cases, and a dev/eval split", () => {
    const again = generateCorpus();
    expect(again.map((d) => d.text)).toEqual(docs.map((d) => d.text));
    expect(docs.length).toBe(36);
    expect(docs.reduce((s, d) => s + d.key.length, 0)).toBeGreaterThanOrEqual(100);
    expect(new Set(docs.map((d) => d.split))).toEqual(new Set(["dev", "eval"]));
    expect(docs.filter((d) => d.category === "clean").every((d) => d.key.length === 0)).toBe(true);
  });
  it("the engine never imports the corpus or its keys", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = `${d}/${n}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
    for (const f of walk("src").filter((p) => /\.(ts|tsx)$/.test(p))) expect(readFileSync(f, "utf8"), f).not.toMatch(/eval\/(generator|corpus|benchmark)/);
  });
});

describe("benchmark A (deterministic)", () => {
  it("runs on the whole corpus and saves observed metrics", async () => {
    const rows = await runArch("A-deterministic", docs);
    const agg = { all: aggregate(rows), dev: aggregate(rows.filter((r) => r.split === "dev")), eval: aggregate(rows.filter((r) => r.split === "eval")) };
    save("A-deterministic", rows, agg);
    expect(rows.length).toBe(docs.length);
  }, 120_000);
});

const which = process.env.AEGIS_BENCH as "B" | "C" | undefined;
describe.skipIf(!which)("benchmark B/C (local model; opt-in)", () => {
  it("runs the selected architecture on a stratified subset", async () => {
    const arch: Arch = which === "B" ? "B-ollama" : "C-hybrid-helios-redteam";
    const n = Number(process.env.AEGIS_BENCH_N ?? 3);
    // stratified: first N defective docs from the EVAL split plus nothing else (held-out) unless AEGIS_BENCH_SPLIT=all
    const pool = docs.filter((d) => d.split === "eval" && d.category === "defective").slice(0, n);
    const partial: DocScore[] = [];
    const rows = await runArch(arch, pool, (s) => { partial.push(s); save(`${arch}-n${n}-partial`, partial, aggregate(partial)); });
    save(`${arch}-n${n}`, rows, aggregate(rows));
    // same subset under A, for an apples-to-apples comparison
    const a = await runArch("A-deterministic", pool);
    save(`A-same-subset-n${n}`, a, aggregate(a));
    expect(rows.length).toBe(pool.length);
  }, 7_200_000);
});

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { evaluateAll } from "../eval/evaluate";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("evaluation harness", () => {
  it("engine source never imports the evaluation key (isolation)", () => {
    for (const f of walk("src").filter((p) => /\.(ts|tsx)$/.test(p))) {
      const s = readFileSync(f, "utf8");
      expect(s, f).not.toMatch(/from\s+["'][^"']*eval\//);
      expect(s, f).not.toMatch(/seededErrors/);
    }
  });
  it("runs the whole corpus and records observed metrics", async () => {
    const { results, totals } = await evaluateAll();
    const slim = results.map((r) => ({ ...r, analysis: undefined }));
    writeFileSync("eval/last-result.json", JSON.stringify({ at: new Date().toISOString(), totals, results: slim }, null, 2));
    // Regression guards only (no tuning targets): the clean control must stay clean; injection doc must be flagged.
    expect(results.find((r) => r.id === "limpio")!.falsePositives).toEqual([]);
    expect(results.find((r) => r.id === "inyeccion")!.missed).toEqual([]);
    expect(totals.expected).toBeGreaterThan(0);
  }, 60_000);
});

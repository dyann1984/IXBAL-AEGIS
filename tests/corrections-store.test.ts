import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { applyCorrections } from "@/core/corrections";
import { parsedFromText } from "@/core/extract";
import { analyzeDocument } from "@/core/orchestrator";
import { buildReport } from "@/core/report";
import { sha256 } from "@/core/ingest";
import { rateLimit, _resetRateLimit } from "@/lib/ratelimit";
import { redact } from "@/lib/redact";
import { DEMO_DOCUMENT } from "@/lib/demo-document";
import type { Analysis } from "@/core/types";

const meta = (t: string) => ({ name: "t.txt", mime: "text/plain", sha256: sha256(Buffer.from(t)), sizeBytes: t.length });

describe("controlled correction", () => {
  let a: Analysis;
  beforeAll(async () => { a = await analyzeDocument(parsedFromText(DEMO_DOCUMENT.text), meta(DEMO_DOCUMENT.text)); });

  it("applies nothing until a human accepts; original text is untouched", () => {
    const r = applyCorrections(a, {});
    expect(r.applied).toHaveLength(0);
    expect(r.text).toBe(a.document.pages.map((p) => p.text).join("\n\n"));
  });
  it("applies an accepted grammar fix and keeps every number, name and date", () => {
    const f = a.findings.find((x) => x.type === "agreement-error")!;
    const r = applyCorrections(a, { [f.id]: { approval: "accepted" } });
    expect(r.text).toContain("La ARRENDATARIA se obliga a mantener");
    expect(r.text).toContain("$8,500.00");
    expect(r.text).toContain("15 de marzo de 2025");
    expect(a.document.pages[0].text).toContain("se obligan"); // input analysis not mutated
  });
  it("a rejected correction is not applied", () => {
    const f = a.findings.find((x) => x.type === "agreement-error")!;
    expect(applyCorrections(a, { [f.id]: { approval: "rejected" } }).applied).toHaveLength(0);
  });
  it("a placeholder correction is skipped until the human edits it, then applied with the edit", () => {
    const f = a.findings.find((x) => x.type === "incomplete-field")!;
    const skip = applyCorrections(a, { [f.id]: { approval: "accepted" } });
    expect(skip.applied).toHaveLength(0);
    expect(skip.skipped[0].reason).toMatch(/marcador/);
    const ok = applyCorrections(a, { [f.id]: { approval: "accepted", editedText: "8,500.00" } });
    expect(ok.text).toContain("será de 8,500.00 pesos");
  });
  it("report records decisions and the original hash", () => {
    const f = a.findings[0];
    const rep = buildReport(a, { [f.id]: { approval: "rejected" } });
    expect(rep).toContain(a.sha256);
    expect(rep).toContain("rejected");
    expect(rep).toMatch(/no sustituye a un profesional/i);
  });
});

describe("local store: isolation and original integrity", () => {
  it("one user cannot read, list or delete another user's analysis; original is never overwritten", async () => {
    process.env.AEGIS_DEV_BYPASS_AUTH = "true";
    const prev = process.cwd();
    const tmp = mkdtempSync(join(tmpdir(), "aegis-"));
    process.chdir(tmp);
    try {
      const store = await import("@/store/local");
      const text = "PRIMERA. Hola.";
      const a = await analyzeDocument(parsedFromText(text), meta(text));
      const original = Buffer.from(text);
      await store.saveAnalysis("alice", a, original);
      expect((await store.loadAnalysis("alice", a.id))?.id).toBe(a.id);
      expect(await store.loadAnalysis("bob", a.id)).toBeNull();
      expect(await store.listAnalyses("bob")).toEqual([]);
      expect(await store.findDuplicate("bob", a.sha256)).toBeNull();
      expect((await store.findDuplicate("alice", a.sha256))?.id).toBe(a.id);
      await expect(store.saveAnalysis("alice", a, Buffer.from("tampered"))).rejects.toThrow(); // wx: no overwrite
      expect(readFileSync(join(tmp, ".aegis-local", "alice", a.id, "original.bin")).toString()).toBe(text);
      await expect(store.loadAnalysis("../alice", a.id)).resolves.toBeNull(); // traversal in owner id
      await expect(store.loadAnalysis("alice", "../../x")).resolves.toBeNull();
      await store.deleteAnalysis("alice", a.id);
      expect(readdirSync(join(tmp, ".aegis-local", "alice"))).toEqual([]);
    } finally {
      process.chdir(prev);
    }
  });
});

describe("rate limit & log redaction", () => {
  it("blocks after the limit and recovers after the window", () => {
    _resetRateLimit();
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, 0).ok).toBe(true);
    expect(rateLimit("k", 3, 1000, 10).ok).toBe(false);
    expect(rateLimit("k", 3, 1000, 1500).ok).toBe(true);
  });
  it("redacts emails, tokens and long numbers", () => {
    const s = redact("user a@b.com key sk-abcdefghijklmnopqrstuvwxyz card 4111 1111 1111 1111 Bearer abc.def");
    expect(s).not.toMatch(/a@b\.com|sk-abc|4111|abc\.def/);
  });
});

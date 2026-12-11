import { describe, expect, it } from "vitest";
import { loadLawText, normArticle } from "@/helios/articles";
import { loadRegistry, matchLaw } from "@/helios/registry";

// Opt-in integration test against the real Cámara de Diputados site: AEGIS_LIVE=1 npx vitest run tests/live.test.ts
describe.skipIf(process.env.AEGIS_LIVE !== "1")("LIVE official sources (Cámara de Diputados)", () => {
  it("loads the official index, matches a law, indexes its articles", async () => {
    const reg = await loadRegistry();
    console.log("LIVE index entries:", reg.entries.length, "fromCache:", reg.fromCache);
    expect(reg.entries.length).toBeGreaterThan(100);
    const m = matchLaw(reg.entries, "Código Civil Federal");
    expect(m.kind).toBe("exact");
    if (m.kind !== "exact") return;
    console.log("LIVE CCF:", m.entry.abbr, m.entry.dofOriginal, m.entry.lastReform, m.entry.pdfUrl);
    const law = await loadLawText(m.entry);
    const n = Object.keys(law.articles).length;
    console.log("LIVE CCF articles indexed:", n, "pages:", law.pages, "sha256:", law.sha256.slice(0, 12));
    expect(n).toBeGreaterThan(2000);
    expect(law.articles[normArticle("1859")]).toBeTruthy();
    expect(law.articles[normArticle("9999")]).toBeUndefined();
    const a = law.articles[normArticle("1859")];
    console.log("LIVE art 1859:", law.text.slice(a.start, a.start + 220).replace(/\s+/g, " "));
    expect(matchLaw(reg.entries, "Ley Imaginaria de Arrendamientos").kind).toBe("none");
  }, 240_000);
});

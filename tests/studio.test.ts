import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { extractDocument, parsedFromText } from "@/core/extract";
import { analyzeDocument } from "@/core/orchestrator";
import { DEMO_DOCUMENT } from "@/lib/demo-document";
import { blocksToHtml, blocksToText, htmlToBlocks, textToBlocks } from "@/studio/blocks";
import { buildLegalDiff, compareDocs, correctedText, wordDiff } from "@/studio/diff";
import { blocksToDocx, blocksToPdf } from "@/studio/export";
import { buildIcs } from "@/studio/ics";
import { addNote, addVisualSignature, deletePages, highlight, mergePdfs, pageCount, parseRanges, reorderPages, rotatePages, splitPdf, VISUAL_SIGNATURE_LABEL } from "@/studio/pdfops";
import { reportBlocks } from "@/studio/report";
import type { DecisionMap } from "@/core/corrections";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const meta = { name: "demo.txt", mime: "text/plain" as const, sha256: "a".repeat(64), sizeBytes: 10 };
const pdfText = async (b: Uint8Array) => (await extractDocument(Buffer.from(b), "application/pdf", undefined, { ocr: false })).pages.map((p) => p.text).join("\n");
async function nPagePdf(n: number, label = "Pagina") {
  const blocks = Array.from({ length: n * 40 }, (_, i) => ({ kind: "p" as const, runs: [{ text: `${label} linea ${i} ` + "texto de relleno ".repeat(6) }] }));
  return (await blocksToPdf(blocks, { title: "t" })).bytes;
}

describe("editor model", () => {
  it("parses the editor HTML subset with bold/italic/headings/lists", () => {
    const b = htmlToBlocks("<h1>TÍTULO</h1><p>Hola <b>mundo</b> y <i>más</i> &amp; fin</p><ul><li>uno</li></ul>");
    expect(b[0]).toMatchObject({ kind: "h1" });
    expect(b[1].runs.some((r) => r.bold && r.text === "mundo")).toBe(true);
    expect(b[1].runs.some((r) => r.italic)).toBe(true);
    expect(blocksToText(b)).toContain("Hola mundo y más & fin");
    expect(htmlToBlocks(blocksToHtml(b))).toEqual(b);
  });
  it("never executes markup: unknown tags and scripts become inert text", () => {
    const b = htmlToBlocks("<p>ok</p><script>alert(1)</script>");
    expect(JSON.stringify(b)).not.toContain("<script");
  });
});

describe("DOCX / PDF export + conversion", () => {
  const blocks = textToBlocks("CONTRATO DE PRUEBA\n\nPRIMERA. El señor López pagará $5,000.00 mensuales.\n\nSEGUNDA. Cláusula con acentos: ñ á é í ó ú.");
  it("exports a valid DOCX that re-imports (mammoth) with the same text", async () => {
    const { bytes } = await blocksToDocx(blocks, { title: "t", brand: true });
    expect(Buffer.from(bytes.slice(0, 2)).toString()).toBe("PK");
    const back = await extractDocument(Buffer.from(bytes), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const t = back.pages[0].text;
    expect(t).toContain("CONTRATO DE PRUEBA");
    expect(t).toContain("López pagará $5,000.00");
    expect(t).toContain("ñ á é í ó ú");
  });
  it("exports a valid PDF whose extracted text equals the source, incl. accents", async () => {
    const { bytes, warnings } = await blocksToPdf(blocks, { title: "t", brand: true });
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
    expect(await pageCount(bytes)).toBeGreaterThanOrEqual(1);
    const t = await pdfText(bytes);
    expect(t).toContain("López pagará $5,000.00");
    expect(t).toContain("ñ á é í ó ú");
    expect(warnings).toEqual([]);
  });
  it("warns when characters cannot be encoded instead of silently dropping them", async () => {
    const r = await blocksToPdf([{ kind: "p", runs: [{ text: "Texto con emoji 😀 y 漢字" }] }], { title: "t" });
    expect(r.warnings.join(" ")).toMatch(/sustituyeron/);
  });
  it("Word → PDF path: DOCX import → blocks → PDF keeps the content", async () => {
    const docx = (await blocksToDocx(blocks, { title: "t" })).bytes;
    const imported = await extractDocument(Buffer.from(docx), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const pdf = await blocksToPdf(textToBlocks(imported.pages[0].text), { title: "t" });
    expect(await pdfText(pdf.bytes)).toContain("El señor López");
  });
  it("PDF → Word path (extraction based) yields an importable DOCX", async () => {
    const pdf = (await blocksToPdf(blocks, { title: "t" })).bytes;
    const text = await pdfText(pdf);
    const docx = await blocksToDocx(textToBlocks(text), { title: "t" });
    const back = await extractDocument(Buffer.from(docx.bytes), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(back.pages[0].text).toContain("PRIMERA");
  });
});

describe("PDF operations (originals are never modified)", () => {
  it("parses ranges strictly", () => {
    expect(parseRanges("1-2,4", 5)).toEqual([0, 1, 3]);
    expect(parseRanges("3-", 5)).toEqual([2, 3, 4]);
    expect(() => parseRanges("9", 5)).toThrow();
    expect(() => parseRanges("a-b", 5)).toThrow();
  });
  it("merge, split, rotate, reorder, delete — and the input bytes stay identical", async () => {
    const a = await nPagePdf(2, "AAA"), b = await nPagePdf(1, "BBB");
    const shaA = sha(a), na = await pageCount(a), nb = await pageCount(b);
    expect(na).toBeGreaterThanOrEqual(2);
    const merged = await mergePdfs([a, b]);
    expect(await pageCount(merged)).toBe(na + nb);
    const parts = await splitPdf(merged, "1;2-3");
    expect(await pageCount(parts[0])).toBe(1);
    expect(await pageCount(parts[1])).toBe(2);
    const rot = await rotatePages(merged, [0], 90);
    expect((await PDFDocument.load(rot)).getPage(0).getRotation().angle).toBe(90);
    expect((await PDFDocument.load(merged)).getPage(0).getRotation().angle).toBe(0);
    const order = Array.from({ length: na + nb }, (_, i) => na + nb - 1 - i);
    const rev = await reorderPages(merged, order);
    expect(await pdfText(rev)).toMatch(/BBB/);
    expect((await pdfText(rev)).indexOf("BBB")).toBeLessThan((await pdfText(rev)).indexOf("AAA"));
    const del = await deletePages(merged, [0]);
    expect(await pageCount(del)).toBe(na + nb - 1);
    await expect(deletePages(merged, Array.from({ length: na + nb }, (_, i) => i))).rejects.toThrow();
    expect(sha(a)).toBe(shaA); // original untouched
  });
  it("annotations, highlight and the visual signature (labelled as NOT an advanced e-signature)", async () => {
    const a = await nPagePdf(1);
    const out = await addVisualSignature(await addNote(await highlight(a, 0, { x: 50, y: 700, w: 100, h: 12 }), 0, { x: 60, y: 300 }, "Revisar cláusula"), 0, { x: 60, y: 120 }, "Ana Prueba");
    expect(await pageCount(out)).toBe(await pageCount(a));
    expect(await pdfText(out)).toContain("FIRMA VISUAL");
    expect(VISUAL_SIGNATURE_LABEL).toMatch(/no es firma electronica avanzada/);
  });
});

describe("AEGIS Legal Diff + accepted corrections → exported PDF", () => {
  it("word diff marks additions/removals", () => {
    const s = wordDiff("el contrato se obligan", "el contrato se obliga");
    expect(s.some((x) => x.type === "del" && x.text.includes("obligan"))).toBe(true);
    expect(s.some((x) => x.type === "add" && x.text.includes("obliga"))).toBe(true);
    const c = compareDocs("uno dos tres", "uno tres cuatro");
    expect(c.added).toBe(1); expect(c.removed).toBe(1);
  });
  it("only accepted corrections reach the exported PDF; original SHA and text are intact; substantive ones are gated", async () => {
    const original = DEMO_DOCUMENT.text;
    const sha0 = sha(Buffer.from(original));
    const a = await analyzeDocument(parsedFromText(original), meta);
    const agr = a.findings.find((f) => f.type === "agreement-error")!;
    const diff = buildLegalDiff(a, {});
    const item = diff.find((x) => x.findingId === agr.id)!;
    expect(item.status).toBe("pending");
    expect(diff.filter((x) => x.substantive).every((x) => x.needsHumanApproval)).toBe(true);
    // pending → not applied
    expect(correctedText(a, {}).applied.length).toBe(0);
    const decisions: DecisionMap = { [agr.id]: { approval: "accepted" } };
    const fixed = correctedText(a, decisions);
    expect(fixed.applied.length).toBe(1);
    const pdf = await blocksToPdf(textToBlocks(fixed.text), { title: "Corregido" });
    const t = await pdfText(pdf.bytes);
    expect(t).toContain("se obliga a");              // correction present
    expect(t).not.toContain("se obligan a mantener"); // old wording gone
    expect(original).toContain("se obligan");          // original text untouched
    expect(sha(Buffer.from(original))).toBe(sha0);
    // rejected stays out
    expect(correctedText(a, { [agr.id]: { approval: "rejected" } }).applied.length).toBe(0);
  });
});

describe("professional report", () => {
  it("builds PDF and DOCX with SHA-256, disclaimer and no unverified claim worded as fact", async () => {
    const a = await analyzeDocument(parsedFromText(DEMO_DOCUMENT.text), meta);
    const blocks = reportBlocks(a, {});
    const txt = blocksToText(blocks);
    expect(txt).toContain(a.sha256);
    expect(txt).toContain("No constituye asesoría jurídica");
    expect(txt).toMatch(/No se consultaron fuentes oficiales/);
    const pdf = await blocksToPdf(blocks, { title: "Reporte", brand: true });
    expect(await pdfText(pdf.bytes)).toContain("Reporte jurídico de revisión preventiva");
    const docx = await blocksToDocx(blocks, { title: "Reporte", brand: true });
    const back = await extractDocument(Buffer.from(docx.bytes), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(back.pages[0].text).toContain("Aviso de revisión profesional");
  });
});

describe("CHRONOS ICS export", () => {
  it("is valid RFC 5545 skeleton and labels every event provisional", async () => {
    const a = await analyzeDocument(parsedFromText(DEMO_DOCUMENT.text), meta);
    const ics = buildIcs([a], new Date("2026-01-01T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    const n = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
    expect(n).toBe(a.timeline.length);
    expect(n).toBeGreaterThan(0);
    expect((ics.match(/END:VEVENT/g) ?? []).length).toBe(n);
    expect(ics).toContain("[Provisional]");
    expect(ics).toContain("NO es un plazo");
    for (const line of ics.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });
});

describe("cloud / Vercel compatibility (static)", () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = `${d}/${n}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
  const files = walk("src").filter((f) => /\.(ts|tsx)$/.test(f));
  it("no runtime dependency on LibreOffice / child processes / absolute Windows paths", () => {
    for (const f of files) {
      const s = readFileSync(f, "utf8");
      expect(s, f).not.toMatch(/(from\s+|require\()\s*["'](node:)?child_process|["'`](soffice|libreoffice)/i);
      expect(s, f).not.toMatch(/["'`][A-Za-z]:\\\\/);
    }
  });
  it("studio libraries are browser-safe (no fs/path/os imports)", () => {
    for (const f of files.filter((x) => x.includes("studio/") && !x.endsWith("ics.ts") && !x.endsWith("diff.ts") && !x.endsWith("report.ts"))) expect(readFileSync(f, "utf8"), f).not.toMatch(/from "node:(fs|path|os)"/);
  });
});

describe("provider selection by environment", () => {
  it("cloud runtime never uses Ollama and says so; external needs keys + consent", async () => {
    const { selectProvider } = await import("@/providers/manager");
    const old = { v: process.env.VERCEL, a: process.env.ANTHROPIC_API_KEY, g: process.env.GEMINI_API_KEY };
    process.env.VERCEL = "1"; delete process.env.ANTHROPIC_API_KEY; delete process.env.GEMINI_API_KEY;
    try {
      const lp = await selectProvider("local-private");
      expect(lp.provider).toBeNull();
      expect(lp.reason).toMatch(/cloud/i);
      const hy = await selectProvider("hybrid", { externalConsent: true });
      expect(hy.provider).toBeNull(); // no keys → deterministic, never simulated
      expect(hy.reason).toMatch(/determinista/);
    } finally { if (old.v === undefined) delete process.env.VERCEL; else process.env.VERCEL = old.v; if (old.a) process.env.ANTHROPIC_API_KEY = old.a; if (old.g) process.env.GEMINI_API_KEY = old.g; }
  });
});

describe("editor XSS sanitiser", () => {
  it("drops scripts, handlers, links, iframes and styles; keeps text and bold", async () => {
    const { sanitizeHtml } = await import("@/studio/blocks");
    const out = sanitizeHtml('<p onclick="x()">hola <b>mundo</b></p><img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">link</a><iframe src="//evil"></iframe><p style="x">fin</p>');
    expect(out).not.toMatch(/onerror|onclick|<script|<img|<a |<iframe|javascript:|style=/i);
    expect(out).toContain("<b>mundo</b>");
    expect(out).toContain("fin");
    expect(sanitizeHtml("&lt;img src=x onerror=alert(1)&gt;")).not.toContain("<img");
  });
});

describe("M006 upload hardening + cloud persistence", () => {
  it("accepts a normal DOCX but rejects zip bombs, huge entry counts and truncated zips", async () => {
    const { validateUpload, inspectZip, IngestError } = await import("@/core/ingest");
    const { blocksToDocx } = await import("@/studio/export");
    const { textToBlocks } = await import("@/studio/blocks");
    const ok = Buffer.from(await (await blocksToDocx(textToBlocks("Hola\n\nMundo"), { title: "t" })).bytes);
    expect(validateUpload(ok, "a.docx", "").mime).toContain("wordprocessingml");
    // Synthetic bomb: a valid DOCX whose central directory claims 2 GB for a 1 KB entry (nothing is decompressed).
    const bomb = Buffer.from(ok);
    const cd = bomb.lastIndexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    bomb.writeUInt32LE(2_000_000_000, cd + 24);
    expect(() => inspectZip(bomb)).toThrow(IngestError);
    const many = Buffer.from(ok); const e = many.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])); many.writeUInt16LE(60000, e + 10);
    expect(() => inspectZip(many)).toThrow(/demasiados/);
    const trunc = ok.subarray(0, ok.length - 40);
    expect(() => validateUpload(trunc, "a.docx", "")).toThrow();
  });

  it("cloud store: writes original once, compensates on row failure, never leaks other owners, rejects bad ids", async () => {
    const c = await import("@/store/cloud");
    const files = new Map<string, Buffer>(); const rows: Record<string, unknown>[] = [];
    let failInsert = false;
    const sb = {
      storage: { from: () => ({
        upload: async (p: string, b: Buffer, o: { upsert: boolean }) => (files.has(p) && !o.upsert ? { error: { m: "exists" } } : (files.set(p, b), { error: null })),
        remove: async (ps: string[]) => { ps.forEach((p) => files.delete(p)); return { error: null }; },
        list: async () => ({ data: [] }),
      }) },
      from: () => ({ insert: async (r: Record<string, unknown>) => (failInsert ? { error: { m: "x" } } : (rows.push(r), { error: null })) }),
    } as unknown as import("@/store/cloud").Sb;
    const a = { id: "11111111-1111-4111-8111-111111111111", documentName: "x.txt", sha256: "a".repeat(64) } as never;
    const owner = "22222222-2222-4222-8222-222222222222";
    failInsert = true;
    await expect(c.saveAnalysisCloud(sb, owner, a, Buffer.from("abc"))).rejects.toThrow();
    expect(files.size).toBe(0); // compensation: no orphan object
    failInsert = false;
    await c.saveAnalysisCloud(sb, owner, a, Buffer.from("abc"));
    expect([...files.keys()]).toEqual([`${owner}/${(a as { id: string }).id}/original.bin`]);
    await expect(c.saveAnalysisCloud(sb, owner, a, Buffer.from("zzz"))).rejects.toThrow(); // original is immutable (no upsert)
    expect(files.get(`${owner}/${(a as { id: string }).id}/original.bin`)!.toString()).toBe("abc");
    await expect(c.saveAnalysisCloud(sb, "../evil", a, Buffer.from("x"))).rejects.toThrow();
    expect(await c.loadAnalysisCloud(sb, "not-a-uuid")).toBeNull();
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { extractDocument, parsedFromText } from "@/core/extract";
import { IngestError } from "@/core/ingest";

describe("extraction", () => {
  it("extracts text and pages from a PDF", async () => {
    const d = await PDFDocument.create();
    const font = await d.embedFont(StandardFonts.Helvetica);
    d.addPage().drawText("PRIMERA. La renta es de 8500 pesos.", { x: 40, y: 700, size: 12, font });
    d.addPage().drawText("SEGUNDA. Segunda pagina.", { x: 40, y: 700, size: 12, font });
    const doc = await extractDocument(Buffer.from(await d.save()), "application/pdf");
    expect(doc.pages).toHaveLength(2);
    expect(doc.pages[0].text).toContain("PRIMERA. La renta");
    expect(doc.fragments.find((f) => f.page === 2)?.label).toBe("SEGUNDA");
  });
  it("warns (without inventing text) when a PDF has no text layer", async () => {
    const d = await PDFDocument.create(); d.addPage();
    const doc = await extractDocument(Buffer.from(await d.save()), "application/pdf");
    expect(doc.warnings.join(" ")).toMatch(/no reconoció texto legible/); // blank page → OCR runs, finds nothing, nothing invented
    expect(doc.pages[0].text.trim()).toBe("");
  });
  it("rejects a corrupt PDF", async () => {
    const bad = Buffer.from("%PDF-1.4\nthis is not a pdf at all");
    await expect(extractDocument(bad, "application/pdf")).rejects.toBeInstanceOf(IngestError);
  });
  it("extracts paragraphs from a DOCX", async () => {
    const docx = new Document({ sections: [{ children: [
      new Paragraph({ children: [new TextRun("CONTRATO")] }),
      new Paragraph({ children: [new TextRun("PRIMERA. Texto de la cláusula.")] }),
    ] }] });
    const doc = await extractDocument(Buffer.from(await Packer.toBuffer(docx)), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    expect(doc.pages[0].text).toContain("PRIMERA. Texto de la cláusula.");
    expect(doc.fragments.some((f) => f.kind === "clause")).toBe(true);
  });
  it("segments with exact offsets and stable ids", () => {
    const a = parsedFromText("TITULO\n\nPRIMERA. Uno.\n\nSEGUNDA. Dos.");
    const b = parsedFromText("TITULO\n\nPRIMERA. Uno.\n\nSEGUNDA. Dos.");
    expect(a.fragments.map((f) => f.id)).toEqual(b.fragments.map((f) => f.id));
    for (const f of a.fragments) expect(a.pages[0].text.slice(f.start, f.end)).toBe(f.text);
  });
  it("runs real OCR (tesseract.js, Spanish) on a rendered image", async () => {
    const png = readFileSync("tests/fixtures/ocr-sample.png");
    const doc = await extractDocument(png, "image/png");
    expect(doc.pages[0].ocr).toBe(true);
    expect(doc.pages[0].text.toUpperCase()).toContain("ARRENDAMIENTO");
  }, 120_000);
  it("OCRs a SCANNED PDF (no text layer) and a MIXED PDF, keeping page numbers and progress", async () => {
    const img = readFileSync("tests/fixtures/ocr-sample.png");
    const d = await PDFDocument.create();
    const font = await d.embedFont(StandardFonts.Helvetica);
    d.addPage().drawText("PRIMERA. Pagina digital con texto seleccionable suficiente.", { x: 40, y: 700, size: 12, font });
    const scanned = d.addPage([700, 220]);
    const png = await d.embedPng(img);
    scanned.drawImage(png, { x: 0, y: 0, width: 700, height: 220 });
    const events: string[] = [];
    const doc = await extractDocument(Buffer.from(await d.save()), "application/pdf", undefined, { onProgress: (p) => events.push(`${p.stage}:${p.page}/${p.of}`) });
    expect(doc.pages[0].ocr).toBe(false);
    expect(doc.pages[1].ocr).toBe(true);
    expect(doc.pages[1].text.toUpperCase()).toContain("ARRENDAMIENTO");
    expect(doc.pages[1].ocrLines?.length).toBeGreaterThan(0); // coordinates recovered
    expect(doc.warnings.join(" ")).toMatch(/PDF mixto/);
    expect(events).toContain("ocr:1/1");
    // findings keep the page of origin
    expect(doc.fragments.some((f) => f.page === 2)).toBe(true);
  }, 120_000);
  it("OCR respects cancellation and the page limit", async () => {
    const img = readFileSync("tests/fixtures/ocr-sample.png");
    const d = await PDFDocument.create();
    const png = await d.embedPng(img);
    for (let i = 0; i < 3; i++) d.addPage([700, 220]).drawImage(png, { x: 0, y: 0, width: 700, height: 220 });
    const bytes = Buffer.from(await d.save());
    let calls = 0;
    const fake = async () => { calls++; return { text: "TEXTO " + calls, confidence: 90 }; };
    process.env.AEGIS_MAX_OCR_PAGES = "10";
    const ac = new AbortController();
    await expect(extractDocument(bytes, "application/pdf", fake, { signal: ac.signal, onProgress: (p) => { if (p.stage === "ocr" && p.page === 1) ac.abort(); } })).rejects.toThrow(/cancelada/);
    expect(calls).toBeLessThanOrEqual(1);
    await expect(extractDocument(bytes, "application/pdf", fake, { maxPages: 2 })).rejects.toThrow(/límite/);
  }, 60_000);
  it("OCR with unreadable output yields a warning, never invented text", async () => {
    const doc = await extractDocument(Buffer.alloc(8), "image/png", async () => ({ text: "", confidence: 10 }));
    expect(doc.pages[0].text).toBe("");
    expect(doc.warnings.join(" ")).toMatch(/OCR/);
  });
});

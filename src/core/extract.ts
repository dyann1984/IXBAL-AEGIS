import type { AllowedMime } from "./ingest";
import { IngestError } from "./ingest";
import { segmentPage } from "./segment";
import type { Page, ParsedDocument } from "./types";

const MAX_PAGES = Number(process.env.AEGIS_MAX_PAGES ?? 100);
const MAX_OCR_PAGES = Number(process.env.AEGIS_MAX_OCR_PAGES ?? 10);
const MIN_OCR_CONFIDENCE = 60;
const MIN_TEXT_CHARS = 20; // below this a PDF page is treated as having no text layer
const MAX_RENDER_PIXELS = 4_000_000;

export function normalizeText(s: string): string {
  return s.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/\u0000/g, "");
}

function build(pages: Page[], warnings: string[]): ParsedDocument {
  const fragments = pages.flatMap(segmentPage);
  return { pages, fragments, warnings };
}

export type OcrLine = { text: string; x0: number; y0: number; x1: number; y1: number; confidence: number };
export type OcrFn = (buf: Buffer) => Promise<{ text: string; confidence: number; lines?: OcrLine[] }>;
export type OcrEngine = { recognize: OcrFn; close: () => Promise<void> };
export type Progress = { stage: "extract" | "ocr"; page: number; of: number };
export type ExtractOptions = { maxPages?: number; onProgress?: (p: Progress) => void; signal?: AbortSignal; ocr?: boolean };

/** Tesseract.js engine (Spanish + English). One worker is reused across the pages of a document. */
export function tesseractEngine(): OcrEngine {
  let worker: import("tesseract.js").Worker | null = null;
  return {
    recognize: async (buf) => {
      const { createWorker } = await import("tesseract.js");
      worker ??= await createWorker(["spa", "eng"], 1, { langPath: `${process.cwd()}/public/tesseract`, gzip: false, cacheMethod: "none" });
      const { data } = await worker.recognize(buf, {}, { blocks: true, text: true });
      const lines: OcrLine[] = [];
      for (const b of (data as { blocks?: { paragraphs?: { lines?: { text: string; bbox: { x0: number; y0: number; x1: number; y1: number }; confidence: number }[] }[] }[] }).blocks ?? [])
        for (const p of b.paragraphs ?? []) for (const l of p.lines ?? []) lines.push({ text: l.text.trim(), ...l.bbox, confidence: l.confidence });
      return { text: data.text, confidence: data.confidence, lines };
    },
    close: async () => { await worker?.terminate(); worker = null; },
  };
}
const asEngine = (o?: OcrFn | OcrEngine): OcrEngine => (typeof o === "function" ? { recognize: o, close: async () => {} } : o ?? tesseractEngine());

function qualityWarning(page: number, conf: number, text: string): string | null {
  if (!text.trim()) return `Página ${page}: el OCR no reconoció texto legible (no se genera texto inventado).`;
  if (conf < MIN_OCR_CONFIDENCE) return `Página ${page}: calidad de OCR baja (confianza del motor ${conf.toFixed(0)}/100). Revise el texto; puede contener errores.`;
  return null;
}

async function fromPdf(buf: Buffer, ocrArg: OcrFn | OcrEngine | undefined, o: ExtractOptions): Promise<ParsedDocument> {
  const maxPages = o.maxPages ?? MAX_PAGES;
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false, disableFontFace: true, verbosity: 0 }).promise;
  } catch (e) {
    console.error("[extract] pdfjs getDocument failed:", e);
    throw new IngestError("CORRUPT", "El PDF está dañado o protegido y no pudo leerse.");
  }
  const warnings: string[] = [];
  if (doc.numPages > maxPages) throw new IngestError("TOO_LARGE", `El PDF tiene ${doc.numPages} páginas; el límite es ${maxPages}.`);

  const pages: Page[] = [];
  const needOcr: number[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    if (o.signal?.aborted) throw new IngestError("CORRUPT", "Operación cancelada.");
    o.onProgress?.({ stage: "extract", page: n, of: doc.numPages });
    const content = await (await doc.getPage(n)).getTextContent();
    let text = "";
    let lastY: number | null = null;
    let lastH = 12;
    for (const it of content.items) {
      if (!("str" in it)) continue;
      const y = it.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 1) text += Math.abs(y - lastY) > lastH * 1.8 ? "\n\n" : "\n";
      else if (text && !text.endsWith(" ") && it.str && !it.str.startsWith(" ")) text += " ";
      text += it.str;
      lastY = y;
      lastH = it.height || lastH;
    }
    const clean = normalizeText(text);
    pages.push({ number: n, text: clean, ocr: false });
    if (clean.trim().length < MIN_TEXT_CHARS) needOcr.push(n);
  }

  if (needOcr.length && o.ocr !== false) {
    const todo = needOcr.slice(0, MAX_OCR_PAGES);
    if (needOcr.length > todo.length) warnings.push(`Se aplicó OCR solo a ${todo.length} de ${needOcr.length} páginas sin texto (límite AEGIS_MAX_OCR_PAGES=${MAX_OCR_PAGES}). Las demás quedaron sin texto.`);
    const engine = asEngine(ocrArg);
    try {
      let done = 0;
      for (const n of todo) { // sequential: bounded memory (one rendered page at a time)
        if (o.signal?.aborted) throw new IngestError("CORRUPT", "Operación cancelada.");
        o.onProgress?.({ stage: "ocr", page: ++done, of: todo.length });
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const scale = Math.min(2, Math.sqrt(MAX_RENDER_PIXELS / (base.width * base.height)));
        const viewport = page.getViewport({ scale });
        const factory = doc.canvasFactory as { create: (w: number, h: number) => { canvas: { toBuffer: (t: string) => Buffer }; context: unknown }; destroy: (c: unknown) => void };
        const cc = factory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
        let png: Buffer;
        try {
          await page.render({ canvasContext: cc.context as never, viewport, canvas: cc.canvas as never }).promise;
          png = cc.canvas.toBuffer("image/png");
        } finally { factory.destroy(cc); }
        const r = await engine.recognize(png);
        const text = normalizeText(r.text);
        const idx = pages.findIndex((p) => p.number === n);
        pages[idx] = { number: n, text, ocr: true, ocrConfidence: r.confidence, ocrLines: r.lines?.map((l) => ({ ...l, x0: l.x0 / scale, y0: l.y0 / scale, x1: l.x1 / scale, y1: l.y1 / scale })) };
        const w = qualityWarning(n, r.confidence, text);
        if (w) warnings.push(w);
      }
    } finally { await engine.close(); }
  } else if (needOcr.length) {
    warnings.push(`${needOcr.length} página(s) sin capa de texto y OCR desactivado.`);
  }
  if (pages.every((p) => p.text.trim().length === 0)) warnings.push("No se obtuvo texto de ninguna página.");
  else if (needOcr.length && needOcr.length < pages.length) warnings.push(`PDF mixto: ${pages.length - needOcr.length} página(s) digitales y ${needOcr.length} escaneadas (OCR).`);
  return build(pages, warnings);
}

async function fromDocx(buf: Buffer): Promise<ParsedDocument> {
  const mammoth = await import("mammoth");
  try {
    const { value, messages } = await mammoth.extractRawText({ buffer: buf });
    const warnings = messages.filter((m) => m.type === "warning").map((m) => m.message).slice(0, 5);
    // DOCX has no fixed pagination: treated as a single logical page (documented limitation).
    warnings.push("DOCX: el documento se trata como una sola página lógica (no hay paginación fija).");
    return build([{ number: 1, text: normalizeText(value), ocr: false }], warnings);
  } catch {
    throw new IngestError("CORRUPT", "El DOCX está dañado y no pudo leerse.");
  }
}

function fromTxt(buf: Buffer): ParsedDocument {
  return build([{ number: 1, text: normalizeText(new TextDecoder("utf-8").decode(buf)), ocr: false }], []);
}

async function fromImage(buf: Buffer, ocrArg: OcrFn | OcrEngine | undefined): Promise<ParsedDocument> {
  const engine = asEngine(ocrArg);
  let res;
  try {
    res = await engine.recognize(buf);
  } catch (e) {
    throw new IngestError("CORRUPT", "No se pudo ejecutar OCR sobre la imagen: " + (e instanceof Error ? e.message : "error desconocido"));
  } finally { await engine.close(); }
  const text = normalizeText(res.text);
  const w = qualityWarning(1, res.confidence, text);
  return build([{ number: 1, text, ocr: true, ocrConfidence: res.confidence, ocrLines: res.lines }], w ? [w.replace("Página 1: ", "")] : []);
}

export async function extractDocument(buf: Buffer, mime: AllowedMime, ocr?: OcrFn | OcrEngine, opts: ExtractOptions = {}): Promise<ParsedDocument> {
  switch (mime) {
    case "application/pdf": return fromPdf(buf, ocr, opts);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document": return fromDocx(buf);
    case "text/plain": return fromTxt(buf);
    case "image/jpeg":
    case "image/png": return fromImage(buf, ocr);
  }
}

/** Build a ParsedDocument directly from plain text (used by synthetic corpus and tests). */
export function parsedFromText(text: string): ParsedDocument {
  return build([{ number: 1, text: normalizeText(text), ocr: false }], []);
}

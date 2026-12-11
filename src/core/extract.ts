import type { AllowedMime } from "./ingest";
import { IngestError } from "./ingest";
import { segmentPage } from "./segment";
import type { Page, ParsedDocument } from "./types";

const MAX_PAGES = Number(process.env.AEGIS_MAX_PAGES ?? 100);
const MIN_OCR_CONFIDENCE = 60;

export function normalizeText(s: string): string {
  return s.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/\u0000/g, "");
}

function build(pages: Page[], warnings: string[]): ParsedDocument {
  const fragments = pages.flatMap(segmentPage);
  return { pages, fragments, warnings };
}

async function fromPdf(buf: Buffer): Promise<ParsedDocument> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  let doc;
  try {
    doc = await pdfjs.getDocument({
      data: new Uint8Array(buf), useSystemFonts: false, disableFontFace: true, verbosity: 0,
    }).promise;
  } catch {
    throw new IngestError("CORRUPT", "El PDF está dañado o protegido y no pudo leerse.");
  }
  const warnings: string[] = [];
  if (doc.numPages > MAX_PAGES) {
    throw new IngestError("TOO_LARGE", `El PDF tiene ${doc.numPages} páginas; el límite es ${MAX_PAGES}.`);
  }
  const pages: Page[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    let text = "";
    let lastY: number | null = null;
    let lastH = 12;
    for (const it of content.items) {
      if (!("str" in it)) continue;
      const y = it.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 1) {
        // bigger vertical gap than a normal line => paragraph break
        text += Math.abs(y - lastY) > lastH * 1.8 ? "\n\n" : "\n";
      } else if (text && !text.endsWith(" ") && it.str && !it.str.startsWith(" ")) {
        text += " ";
      }
      text += it.str;
      lastY = y;
      lastH = it.height || lastH;
    }
    pages.push({ number: n, text: normalizeText(text), ocr: false });
  }
  if (pages.every((p) => p.text.trim().length < 20)) {
    warnings.push(
      "El PDF no contiene texto seleccionable (probablemente escaneado). El OCR de PDF escaneado aún no está implementado: súbelo como imagen JPG/PNG por página.",
    );
  }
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
  const text = normalizeText(new TextDecoder("utf-8").decode(buf));
  return build([{ number: 1, text, ocr: false }], []);
}

export type OcrFn = (buf: Buffer) => Promise<{ text: string; confidence: number }>;

/** Default OCR: Tesseract.js (Spanish). Language data is fetched by tesseract.js on first use. */
export const tesseractOcr: OcrFn = async (buf) => {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("spa");
  try {
    const { data } = await worker.recognize(buf);
    return { text: data.text, confidence: data.confidence };
  } finally {
    await worker.terminate();
  }
};

async function fromImage(buf: Buffer, ocr: OcrFn): Promise<ParsedDocument> {
  const warnings: string[] = [];
  let res;
  try {
    res = await ocr(buf);
  } catch (e) {
    throw new IngestError("CORRUPT", "No se pudo ejecutar OCR sobre la imagen: " + (e instanceof Error ? e.message : "error desconocido"));
  }
  const text = normalizeText(res.text);
  if (res.confidence < MIN_OCR_CONFIDENCE) {
    warnings.push(`Calidad de OCR baja (confianza del motor: ${res.confidence.toFixed(0)}/100). Revisa el texto: puede contener errores.`);
  }
  if (!text.trim()) warnings.push("El OCR no reconoció texto legible. No se genera texto inventado.");
  return build([{ number: 1, text, ocr: true, ocrConfidence: res.confidence }], warnings);
}

export async function extractDocument(buf: Buffer, mime: AllowedMime, ocr: OcrFn = tesseractOcr): Promise<ParsedDocument> {
  switch (mime) {
    case "application/pdf": return fromPdf(buf);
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

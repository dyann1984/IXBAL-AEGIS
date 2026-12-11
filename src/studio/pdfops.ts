import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

/** Page-level PDF operations. They ALWAYS return a new byte array; the input is never modified (originals stay intact). */
const load = (b: Uint8Array) => PDFDocument.load(b, { ignoreEncryption: false, updateMetadata: false });

export class PdfOpError extends Error {}

/** "1-3,5,8-" style ranges (1-based, inclusive) → sorted unique zero-based indices. */
export function parseRanges(spec: string, total: number): number[] {
  const out = new Set<number>();
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    let a: number, b: number;
    if (/^\d+$/.test(part)) a = b = Number(part);
    else { const m = /^(\d*)-(\d*)$/.exec(part); if (!m) throw new PdfOpError(`Rango inválido: «${part}»`); a = m[1] ? Number(m[1]) : 1; b = m[2] ? Number(m[2]) : total; }
    if (a < 1 || b > total || a > b) throw new PdfOpError(`Rango fuera del documento (1-${total}): «${part}»`);
    for (let i = a; i <= b; i++) out.add(i - 1);
  }
  return [...out].sort((x, y) => x - y);
}

export async function pageCount(b: Uint8Array) { return (await load(b)).getPageCount(); }

export async function mergePdfs(inputs: Uint8Array[]): Promise<Uint8Array> {
  if (inputs.length < 2) throw new PdfOpError("Se necesitan al menos 2 PDF.");
  const out = await PDFDocument.create();
  for (const b of inputs) { const d = await load(b); for (const p of await out.copyPages(d, d.getPageIndices())) out.addPage(p); }
  return out.save();
}

export async function extractPages(b: Uint8Array, indices: number[]): Promise<Uint8Array> {
  const d = await load(b);
  if (!indices.length) throw new PdfOpError("Selección vacía.");
  const out = await PDFDocument.create();
  for (const p of await out.copyPages(d, indices)) out.addPage(p);
  return out.save();
}

/** Split into one PDF per range group, e.g. "1-2,3-5". Each group becomes a file. */
export async function splitPdf(b: Uint8Array, spec: string): Promise<Uint8Array[]> {
  const total = await pageCount(b);
  const groups = spec.split(";").map((s) => s.trim()).filter(Boolean);
  if (!groups.length) throw new PdfOpError("Indique rangos separados por «;».");
  const out: Uint8Array[] = [];
  for (const g of groups) out.push(await extractPages(b, parseRanges(g, total)));
  return out;
}

export async function rotatePages(b: Uint8Array, indices: number[], angle: 90 | 180 | 270): Promise<Uint8Array> {
  const d = await load(b);
  for (const i of indices) { const p = d.getPage(i); p.setRotation(degrees((p.getRotation().angle + angle) % 360)); }
  return d.save();
}

/** order = new sequence of zero-based page indices (may omit pages = delete them from the COPY). */
export async function reorderPages(b: Uint8Array, order: number[]): Promise<Uint8Array> {
  const total = await pageCount(b);
  if (!order.length || order.some((i) => !Number.isInteger(i) || i < 0 || i >= total)) throw new PdfOpError("Orden de páginas inválido.");
  return extractPages(b, order);
}

export async function deletePages(b: Uint8Array, indices: number[]): Promise<Uint8Array> {
  const total = await pageCount(b);
  const del = new Set(indices);
  const keep = Array.from({ length: total }, (_, i) => i).filter((i) => !del.has(i));
  if (!keep.length) throw new PdfOpError("No se puede eliminar todas las páginas.");
  return extractPages(b, keep);
}

/** Translucent highlight rectangle (PDF user space: origin bottom-left, points). */
export async function highlight(b: Uint8Array, pageIndex: number, r: { x: number; y: number; w: number; h: number }, color: [number, number, number] = [1, 0.92, 0.2]): Promise<Uint8Array> {
  const d = await load(b);
  d.getPage(pageIndex).drawRectangle({ x: r.x, y: r.y, width: r.w, height: r.h, color: rgb(...color), opacity: 0.35 });
  return d.save();
}

/** Visible note (drawn content, not a PDF comment object): boxed text. */
export async function addNote(b: Uint8Array, pageIndex: number, at: { x: number; y: number }, text: string): Promise<Uint8Array> {
  const d = await load(b);
  const f = await d.embedFont(StandardFonts.Helvetica);
  const p = d.getPage(pageIndex);
  const t = text.replace(/[^\x20-\x7E¡-ÿ]/g, "?").slice(0, 140);
  const w = f.widthOfTextAtSize(t, 9) + 10;
  p.drawRectangle({ x: at.x, y: at.y, width: w, height: 16, color: rgb(1, 0.97, 0.7), borderColor: rgb(0.72, 0.58, 0.18), borderWidth: 0.8 });
  p.drawText(t, { x: at.x + 5, y: at.y + 5, size: 9, font: f, color: rgb(0.1, 0.1, 0.1) });
  return d.save();
}

export const VISUAL_SIGNATURE_LABEL = "FIRMA VISUAL - no es firma electronica avanzada ni cualificada";

/** Visual signature stamp (optional PNG image + name + date). It has NO cryptographic validity and says so on the page. */
export async function addVisualSignature(b: Uint8Array, pageIndex: number, at: { x: number; y: number }, name: string, png?: Uint8Array, dateISO = new Date().toISOString().slice(0, 10)): Promise<Uint8Array> {
  const d = await load(b);
  const f = await d.embedFont(StandardFonts.Helvetica);
  const fb = await d.embedFont(StandardFonts.HelveticaBold);
  const p = d.getPage(pageIndex);
  let y = at.y;
  if (png) { const img = await d.embedPng(png); const s = Math.min(1, 150 / img.width, 50 / img.height); p.drawImage(img, { x: at.x, y: y + 12, width: img.width * s, height: img.height * s }); y += img.height * s + 12; }
  const safe = name.replace(/[^\x20-\x7E¡-ÿ]/g, "?").slice(0, 60);
  p.drawLine({ start: { x: at.x, y: at.y + 10 }, end: { x: at.x + 170, y: at.y + 10 }, thickness: 0.7, color: rgb(0.2, 0.2, 0.2) });
  p.drawText(safe, { x: at.x, y: at.y, size: 9, font: fb, color: rgb(0.1, 0.1, 0.1) });
  p.drawText(`${dateISO} - ${VISUAL_SIGNATURE_LABEL}`, { x: at.x, y: at.y - 10, size: 6, font: f, color: rgb(0.45, 0.1, 0.1) });
  void y;
  return d.save();
}

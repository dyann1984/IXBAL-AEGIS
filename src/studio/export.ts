import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun, Footer, PageNumber } from "docx";
import { PDFDocument, PDFFont, StandardFonts, rgb } from "pdf-lib";
import type { Block, Run } from "./blocks";

export type ExportMeta = { title: string; subtitle?: string; footer?: string; brand?: boolean };
export type ExportResult = { bytes: Uint8Array; warnings: string[] };

// ---------------- DOCX ----------------
const HEAD = { h1: HeadingLevel.HEADING_1, h2: HeadingLevel.HEADING_2, h3: HeadingLevel.HEADING_3 } as const;

export async function blocksToDocx(blocks: Block[], meta: ExportMeta): Promise<ExportResult> {
  const children: Paragraph[] = [];
  if (meta.brand) children.push(new Paragraph({ children: [new TextRun({ text: "IXBAL ", bold: true, color: "7A7F85", size: 32 }), new TextRun({ text: "AEGIS", bold: true, color: "B8962E", size: 32 })], spacing: { after: 120 } }));
  const run = (r: Run) => new TextRun({ text: r.text, bold: r.bold, italics: r.italic });
  for (const b of blocks) {
    if (b.kind === "h1" || b.kind === "h2" || b.kind === "h3") children.push(new Paragraph({ heading: HEAD[b.kind], children: b.runs.map(run), spacing: { before: 200, after: 120 } }));
    else if (b.kind === "li") children.push(new Paragraph({ bullet: { level: 0 }, children: b.runs.map(run) }));
    else if (b.kind === "quote") children.push(new Paragraph({ indent: { left: 720 }, children: b.runs.map((r) => new TextRun({ text: r.text, bold: r.bold, italics: true })) }));
    else children.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120 }, children: b.runs.map(run) }));
  }
  const doc = new Document({
    title: meta.title, creator: "IXBAL AEGIS",
    sections: [{
      children,
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `${meta.footer ?? "IXBAL AEGIS"} · pág. `, size: 16, color: "888888" }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "888888" })] })] }) },
    }],
  });
  const blob = await Packer.toBlob(doc);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), warnings: [] };
}

// ---------------- PDF ----------------
const PAGE = { w: 595.28, h: 841.89, m: 56 };

export async function blocksToPdf(blocks: Block[], meta: ExportMeta): Promise<ExportResult> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(meta.title); pdf.setCreator("IXBAL AEGIS"); pdf.setProducer("IXBAL AEGIS (pdf-lib)");
  const fonts = { r: await pdf.embedFont(StandardFonts.TimesRoman), b: await pdf.embedFont(StandardFonts.TimesRomanBold), i: await pdf.embedFont(StandardFonts.TimesRomanItalic), bi: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic) };
  const sans = await pdf.embedFont(StandardFonts.HelveticaBold);
  const charset = new Set(fonts.r.getCharacterSet());
  let lost = 0;
  const clean = (s: string) => Array.from(s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/ /g, " ")).map((ch) => {
    const cp = ch.codePointAt(0)!;
    if (cp === 10 || charset.has(cp)) return ch;
    lost++; return "?";
  }).join("");

  let page = pdf.addPage([PAGE.w, PAGE.h]);
  let y = PAGE.h - PAGE.m;
  const contentW = PAGE.w - PAGE.m * 2;
  const newPage = () => { page = pdf.addPage([PAGE.w, PAGE.h]); y = PAGE.h - PAGE.m; };

  if (meta.brand) {
    page.drawText("IXBAL", { x: PAGE.m, y, size: 20, font: sans, color: rgb(0.45, 0.48, 0.52) });
    page.drawText("AEGIS", { x: PAGE.m + sans.widthOfTextAtSize("IXBAL ", 20), y, size: 20, font: sans, color: rgb(0.72, 0.58, 0.18) });
    y -= 10;
    page.drawLine({ start: { x: PAGE.m, y }, end: { x: PAGE.w - PAGE.m, y }, thickness: 1, color: rgb(0.72, 0.58, 0.18) });
    y -= 26;
  }

  const pick = (r: Run, forceBold = false): PDFFont => ((r.bold || forceBold) && r.italic ? fonts.bi : (r.bold || forceBold) ? fonts.b : r.italic ? fonts.i : fonts.r);

  for (const b of blocks) {
    const size = b.kind === "h1" ? 17 : b.kind === "h2" ? 14 : b.kind === "h3" ? 12.5 : 11;
    const lead = size * 1.4;
    const heading = b.kind.startsWith("h");
    const indent = b.kind === "li" ? 16 : b.kind === "quote" ? 24 : 0;
    // tokens: words with their font
    const tokens: { t: string; f: PDFFont }[] = [];
    if (b.kind === "li") tokens.push({ t: "•", f: fonts.r });
    for (const r of b.runs) for (const w of clean(r.text).split(/(\s+)/).filter((x) => x !== "")) tokens.push({ t: w, f: pick(r, heading) });
    if (heading) y -= size * 0.5;
    let line: { t: string; f: PDFFont }[] = [];
    let lw = 0;
    const emit = () => {
      if (y - lead < PAGE.m + 20) newPage();
      let x = PAGE.m + indent;
      for (const tk of line) { if (tk.t.trim() === "" && x === PAGE.m + indent) continue; page.drawText(tk.t, { x, y: y - size, size, font: tk.f, color: heading ? rgb(0.1, 0.1, 0.1) : rgb(0.12, 0.12, 0.12) }); x += tk.f.widthOfTextAtSize(tk.t, size); }
      y -= lead; line = []; lw = 0;
    };
    for (const tk of tokens) {
      const w = tk.f.widthOfTextAtSize(tk.t, size);
      if (lw + w > contentW - indent && tk.t.trim() !== "") emit();
      line.push(tk); lw += w;
    }
    if (line.length) emit();
    y -= heading ? size * 0.3 : size * 0.6;
  }

  const foot = clean(meta.footer ?? "IXBAL AEGIS · Análisis preventivo; no sustituye a un profesional del derecho");
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    const t = `${foot} · pág. ${i + 1}/${pages.length}`;
    p.drawText(t, { x: PAGE.m, y: 28, size: 8, font: fonts.r, color: rgb(0.45, 0.45, 0.45) });
  });
  const warnings = lost ? [`${lost} carácter(es) fuera del conjunto WinAnsi se sustituyeron por «?» en el PDF.`] : [];
  return { bytes: await pdf.save(), warnings };
}

/** Word → PDF without LibreOffice: structure (headings, paragraphs, bold/italic, lists) is preserved; layout/styles/images/tables are not. */
export const WORD_TO_PDF_WARNING = "Conversión Word→PDF basada en el contenido: se conservan títulos, párrafos, negritas/cursivas y listas; NO se conservan tipografías, tablas, imágenes, encabezados ni la paginación original. Revise el resultado.";
export const PDF_TO_WORD_WARNING = "Conversión PDF→Word basada en extracción de texto: se pierde el diseño original; los PDF escaneados dependen de OCR.";

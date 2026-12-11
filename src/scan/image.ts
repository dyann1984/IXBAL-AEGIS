// Browser-side page image operations (canvas). Pure client code: nothing is uploaded.
export type PageEdit = { rotate: 0 | 90 | 180 | 270; contrast: number; crop: { l: number; t: number; r: number; b: number } }; // crop in percent per side
export const DEFAULT_EDIT: PageEdit = { rotate: 0, contrast: 1, crop: { l: 0, t: 0, r: 0, b: 0 } };
export const LIMITS = { maxPages: 12, maxBytesPerImage: 12 * 1024 * 1024, maxSide: 2200 };

export async function loadBitmap(blob: Blob): Promise<ImageBitmap> {
  if (blob.size > LIMITS.maxBytesPerImage) throw new Error("La imagen supera 12 MB.");
  return createImageBitmap(blob);
}

/** Applies crop, rotation and contrast; downsizes to maxSide to bound memory. Returns a canvas. */
export function renderEdited(src: ImageBitmap, e: PageEdit): HTMLCanvasElement {
  const cl = Math.min(45, Math.max(0, e.crop.l)), cr = Math.min(45, Math.max(0, e.crop.r));
  const ct = Math.min(45, Math.max(0, e.crop.t)), cb = Math.min(45, Math.max(0, e.crop.b));
  const sx = (src.width * cl) / 100, sy = (src.height * ct) / 100;
  const sw = Math.max(8, src.width * (1 - (cl + cr) / 100)), sh = Math.max(8, src.height * (1 - (ct + cb) / 100));
  const scale = Math.min(1, LIMITS.maxSide / Math.max(sw, sh));
  const w = Math.round(sw * scale), h = Math.round(sh * scale);
  const swap = e.rotate === 90 || e.rotate === 270;
  const c = document.createElement("canvas");
  c.width = swap ? h : w; c.height = swap ? w : h;
  const g = c.getContext("2d")!;
  g.filter = `contrast(${e.contrast}) grayscale(1)`;
  g.translate(c.width / 2, c.height / 2);
  g.rotate((e.rotate * Math.PI) / 180);
  g.drawImage(src, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
  return c;
}

export const canvasToBlob = (c: HTMLCanvasElement, q = 0.9) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo codificar la imagen."))), "image/jpeg", q));

/** Builds a PDF (one image per page) with pdf-lib. */
export async function imagesToPdf(jpegs: Blob[], title: string): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.setTitle(title); pdf.setCreator("IXBAL AEGIS (captura local)");
  for (const j of jpegs) {
    const img = await pdf.embedJpg(new Uint8Array(await j.arrayBuffer()));
    const maxW = 595, scale = Math.min(1, maxW / img.width);
    const page = pdf.addPage([img.width * scale, img.height * scale]);
    page.drawImage(img, { x: 0, y: 0, width: img.width * scale, height: img.height * scale });
  }
  return pdf.save();
}
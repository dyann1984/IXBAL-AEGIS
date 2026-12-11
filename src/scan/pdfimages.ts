/** Renders PDF pages to JPEG blobs in the browser (for scanned PDFs without a text layer, to feed the in-browser OCR). */
export async function pdfToImages(bytes: Uint8Array, maxPages = 10, scale = 2): Promise<Blob[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
  if (doc.numPages > maxPages) throw new Error(`El PDF tiene ${doc.numPages} páginas; para OCR en el navegador el límite es ${maxPages}.`);
  const out: Blob[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n); const vp = p.getViewport({ scale });
    const c = document.createElement("canvas"); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    await p.render({ canvasContext: c.getContext("2d")!, viewport: vp, canvas: c } as never).promise;
    out.push(await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo rasterizar la página."))), "image/jpeg", 0.9)));
  }
  return out;
}
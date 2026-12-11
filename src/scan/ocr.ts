// Browser OCR with tesseract.js, fully self-hosted (/tesseract/*) so it works under the CSP and on Vercel.
// Runs in a Web Worker; real progress; cancellable (terminates the worker).
export type OcrProgress = { page: number; of: number; status: string; pct: number };
export type OcrHandle = { cancel: () => void };

export async function ocrImages(
  images: Blob[],
  opts: { onProgress?: (p: OcrProgress) => void; signal?: AbortSignal },
): Promise<{ pages: { text: string; confidence: number }[]; text: string }> {
  const { createWorker } = await import("tesseract.js");
  let cur = 1;
  const worker = await createWorker(["spa", "eng"], 1, {
    workerPath: "/tesseract/worker.min.js",
    corePath: "/tesseract",
    langPath: "/tesseract",
    gzip: false,
    cacheMethod: "none",
    logger: (m: { status: string; progress: number }) => opts.onProgress?.({ page: cur, of: images.length, status: m.status, pct: Math.round((m.progress ?? 0) * 100) }),
  });
  const abort = () => { void worker.terminate(); };
  opts.signal?.addEventListener("abort", abort, { once: true });
  try {
    const pages: { text: string; confidence: number }[] = [];
    for (let i = 0; i < images.length; i++) {
      if (opts.signal?.aborted) throw new DOMException("cancelado", "AbortError");
      cur = i + 1;
      const { data } = await worker.recognize(images[i]);
      pages.push({ text: data.text ?? "", confidence: data.confidence ?? 0 });
    }
    return { pages, text: pages.map((p) => p.text.trim()).filter(Boolean).join("\n\n") };
  } finally {
    opts.signal?.removeEventListener("abort", abort);
    await worker.terminate().catch(() => {});
  }
}
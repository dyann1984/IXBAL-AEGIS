"use client";
import { useEffect, useRef, useState } from "react";

/** PDF viewer rendered on <canvas> with PDF.js (the browser's embedded viewer is blocked by CSP object-src/frame-src). */
export function PdfViewer({ data, page, className, testId }: { data: Uint8Array | null; page?: number; className?: string; testId?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ kind: "idle" | "loading" | "ok" | "error"; pages?: number; msg?: string }>({ kind: "idle" });

  useEffect(() => {
    let cancelled = false;
    const set = (v: typeof state) => queueMicrotask(() => { if (!cancelled) setState(v); });
    if (!data) { set({ kind: "idle" }); return () => { cancelled = true; }; }
    set({ kind: "loading" });
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({ data: data.slice(0) });
        const doc = await task.promise;
        if (cancelled) return;
        const el = host.current; if (!el) return;
        el.replaceChildren();
        const width = Math.max(280, el.clientWidth - 16);
        for (let n = 1; n <= doc.numPages; n++) {
          const p = await doc.getPage(n);
          const base = p.getViewport({ scale: 1 });
          const vp = p.getViewport({ scale: Math.min(2, width / base.width) * (window.devicePixelRatio > 1 ? 1.5 : 1) });
          const c = document.createElement("canvas");
          c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
          c.style.width = "100%"; c.style.height = "auto"; c.style.marginBottom = "10px"; c.style.background = "#fff"; c.style.borderRadius = "2px";
          c.dataset.page = String(n);
          el.appendChild(c);
          await p.render({ canvasContext: c.getContext("2d")!, viewport: vp, canvas: c } as never).promise;
          if (cancelled) return;
        }
        set({ kind: "ok", pages: doc.numPages });
      } catch (e) {
        set({ kind: "error", msg: e instanceof Error ? e.message : "No se pudo dibujar el PDF." });
      }
    })();
    return () => { cancelled = true; };
  }, [data]);

  useEffect(() => {
    if (state.kind !== "ok" || !page) return;
    host.current?.querySelector<HTMLElement>(`canvas[data-page="${page}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [page, state.kind]);

  return (
    <div className={className}>
      {state.kind === "loading" && <p role="status" className="p-2 text-xs text-turquoise">Dibujando PDF…</p>}
      {state.kind === "error" && <p role="alert" className="p-2 text-sm text-risk">No se pudo visualizar el PDF: {state.msg}</p>}
      {state.kind === "ok" && <p className="sr-only" data-testid="pdf-pages">{state.pages} páginas</p>}
      <div ref={host} className="max-h-[60vh] overflow-auto rounded border border-gold/20 bg-black/30 p-2" data-testid={testId ?? "pdf-canvas"} aria-label="Vista previa del PDF" />
    </div>
  );
}
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileUp, RotateCw, ScanLine, Trash2, X, FileDown, Contrast } from "lucide-react";
import { DEFAULT_EDIT, LIMITS, canvasToBlob, imagesToPdf, loadBitmap, renderEdited, type PageEdit } from "@/scan/image";
import { ocrImages } from "@/scan/ocr";
import { pdfToImages } from "@/scan/pdfimages";
import { PdfViewer } from "./PdfViewer";
import { ScanRing, type Step } from "./ScanRing";
import { ReviewView } from "./ReviewView";
import type { Analysis } from "@/core/types";

type Page = { id: number; src: ImageBitmap; edit: PageEdit; thumb: string };
type Props = { mode: "persist" | "transient"; after?: (id: string) => string };

const STEPS = [
  { id: "capture", label: "Capturar documento" },
  { id: "integrity", label: "Validar integridad (SHA-256)" },
  { id: "ocr", label: "Extraer texto (OCR en el navegador)" },
  { id: "agents", label: "Agentes AEGIS: errores, contradicciones, fraude, fundamentos" },
  { id: "result", label: "Resultado y propuestas de corrección" },
];

const sha256Hex = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");

export function ScannerPanel({ mode, after, autoCamera }: Props & { autoCamera?: boolean }) {
  const router = useRouter();
  const [pages, setPages] = useState<Page[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [cam, setCam] = useState<"off" | "on" | "denied">("off");
  const [msg, setMsg] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>(STEPS.map((s) => ({ ...s, state: "idle" as const })));
  const [pct, setPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docBytes, setDocBytes] = useState<Uint8Array | null>(null);
  const [drag, setDrag] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const abort = useRef<AbortController | null>(null);
  const nextId = useRef(1);

  const setStep = useCallback((id: string, state: Step["state"], note?: string) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, state, note } : s))), []);
  const stopCam = useCallback(() => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam("off"); }, []);
  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); }, []);
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);
  // Deep link from the dashboard "Cámara" action (/scan?cam=1): open the viewfinder immediately.
  useEffect(() => {
    if (!autoCamera) return;
    void startCam();
  }, [autoCamera]);

  async function startCam() {
    setMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) { setCam("denied"); return setMsg("Este navegador no ofrece acceso a la cámara aquí (se requiere HTTPS). Use «Tomar foto con el dispositivo» o «Cargar archivo»."); }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false });
      stream.current = s; setCam("on");
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = s; void video.current.play(); } });
    } catch { setCam("denied"); setMsg("No se concedió permiso de cámara. Puede cargar una imagen manualmente."); }
  }

  const thumbOf = (src: ImageBitmap, edit: PageEdit) => {
    const c = renderEdited(src, edit); const t = document.createElement("canvas"); const k = 160 / Math.max(c.width, c.height);
    t.width = Math.max(1, Math.round(c.width * k)); t.height = Math.max(1, Math.round(c.height * k)); t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height); return t.toDataURL("image/jpeg", 0.6);
  };
  async function addBlob(b: Blob) {
    if (pages.length >= LIMITS.maxPages) return setMsg(`Máximo ${LIMITS.maxPages} páginas por captura.`);
    try { const src = await loadBitmap(b); const edit = { ...DEFAULT_EDIT, crop: { ...DEFAULT_EDIT.crop } }; const p = { id: nextId.current++, src, edit, thumb: thumbOf(src, edit) }; setPages((x) => [...x, p]); setSel(p.id); setMsg(null); }
    catch (e) { setMsg(e instanceof Error ? e.message : "No se pudo leer la imagen."); }
  }
  async function capture() {
    const v = video.current; if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d")!.drawImage(v, 0, 0);
    await addBlob(await canvasToBlob(c, 0.92));
  }
  const MAX_FILE = 4 * 1024 * 1024;
  async function onFiles(files: FileList | File[] | null) {
    if (!files) return;
    const errors: string[] = [];
    for (const f of Array.from(files)) {
      const n = f.name.toLowerCase();
      if (f.type.startsWith("image/") || /\.(jpe?g|png)$/.test(n)) {
        if (!/^image\/(jpeg|png)$/.test(f.type) && !/\.(jpe?g|png)$/.test(n)) { errors.push(`«${f.name}»: solo se admiten imágenes JPG y PNG (recibido ${f.type || "desconocido"}).`); continue; }
        await addBlob(f);
      } else if (f.type === "text/plain" || n.endsWith(".txt")) {
        if (f.size > 200_000) { errors.push(`«${f.name}»: el texto supera 200 KB.`); continue; }
        setText(await f.text()); setDocFile(null); setDocBytes(null); setStep("capture", "done", "texto cargado");
      } else if (f.type === "application/pdf" || n.endsWith(".pdf") || n.endsWith(".docx")) {
        if (f.size > MAX_FILE) { errors.push(`«${f.name}»: ${(f.size / 1048576).toFixed(1)} MB; el límite del servicio es 4 MB.`); continue; }
        if (f.size === 0) { errors.push(`«${f.name}»: el archivo está vacío.`); continue; }
        setDocFile(f); setText(""); setAnalysis(null);
        setDocBytes(n.endsWith(".pdf") || f.type === "application/pdf" ? new Uint8Array(await f.arrayBuffer()) : null);
        setStep("capture", "done", f.name);
      } else errors.push(`«${f.name}»: formato no admitido (${f.type || "sin tipo"}). Formatos válidos: PDF, DOCX, TXT, JPG, JPEG y PNG.`);
    }
    setMsg(errors.length ? errors.join(" ") : docFile || files.length ? "Documento listo: pulse «Escanear documento» para analizarlo." : null);
  }  const cur = pages.find((p) => p.id === sel) ?? null;
  const patch = (id: number, f: (e: PageEdit) => PageEdit) => setPages((all) => all.map((p) => { if (p.id !== id) return p; const edit = f(p.edit); return { ...p, edit, thumb: thumbOf(p.src, edit) }; }));
  const remove = (id: number) => { setPages((all) => all.filter((p) => p.id !== id)); setSel((s) => (s === id ? null : s)); };

  async function buildImages(): Promise<Blob[]> { return Promise.all(pages.map((p) => canvasToBlob(renderEdited(p.src, p.edit)))); }
  async function makePdf() {
    try { const bytes = await imagesToPdf(await buildImages(), "Captura IXBAL AEGIS"); const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" })); setPdfUrl(url); setMsg("PDF generado en su navegador (no se envió a ningún servidor)."); }
    catch { setMsg("No se pudo generar el PDF."); }
  }

  async function run() {
    setBusy(true); setMsg(null); setAnalysis(null); setPct(0);
    setSteps(STEPS.map((s) => ({ ...s, state: "idle" as const })));
    const ac = new AbortController(); abort.current = ac;
    try {
      let t = text;
      let ocrSource: Blob[] | null = pages.length ? await buildImages() : null;
      if (docFile) {
        setStep("capture", "done", docFile.name); setStep("integrity", "running");
        const fd = new FormData(); fd.set("file", docFile);
        if (mode === "transient") {
          const r = await fetch("/api/scan/file", { method: "POST", body: fd, signal: ac.signal });
          const j = await r.json().catch(() => ({}));
          if (r.ok) { setStep("integrity", "done", "SHA-256 calculado"); setStep("ocr", "skipped", "texto digital"); setStep("agents", "done", "motor determinista"); setStep("result", "done", "no se guardó nada en el servidor"); setAnalysis(j.analysis as Analysis); return; }
          if (j.code !== "NO_TEXT") throw new Error(j.error ?? `El servidor respondió ${r.status}.`);
        } else {
          fd.set("mode", "deterministic");
          const r = await fetch("/api/analyze", { method: "POST", body: fd, signal: ac.signal });
          if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error ?? `El servidor respondió ${r.status}.`);
          if (r.headers.get("content-type")?.includes("application/json")) { const j = await r.json(); router.push(after ? after(j.id) : `/review/${j.id}`); return; }
          const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ""; let id = ""; let code = ""; let em = "";
          for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue; const ev = JSON.parse(line); if (ev.t === "stage") setStep("integrity", "done", String(ev.stage)); if (ev.t === "error") { code = ev.code ?? ""; em = ev.error; } if (ev.t === "done") id = ev.id; } }
          if (id) { setStep("agents", "done"); setStep("result", "done", "guardado en su cuenta"); router.push(after ? after(id) : `/review/${id}`); return; }
          if (code !== "NO_TEXT") throw new Error(em || "El análisis no devolvió resultado.");
        }
        // Scanned PDF (no text layer): rasterise in the browser and OCR locally.
        if (!docBytes) throw new Error("El documento no contiene texto extraíble.");
        setMsg("PDF escaneado (sin capa de texto): se aplica OCR en su navegador."); setStep("integrity", "done", "sin capa de texto");
        ocrSource = await pdfToImages(docBytes);
      }
      if (ocrSource) {
        if (!docFile) setStep("capture", "done", `${pages.length} página(s)`);
        setStep("ocr", "running");
        const r = await ocrImages(ocrSource, { signal: ac.signal, onProgress: (p) => setPct(Math.round(((p.page - 1) / p.of) * 100 + p.pct / p.of)) });
        t = r.text; setText(t);
        const conf = Math.round(r.pages.reduce((a, p) => a + p.confidence, 0) / Math.max(1, r.pages.length));
        setStep("ocr", "done", `${t.length} caracteres · confianza OCR media ${conf}%`);
      } else { if (!t.trim()) throw new Error("Capture, cargue una imagen o un texto primero."); setStep("capture", "done"); setStep("ocr", "skipped", "no requerido"); }
      if (t.trim().length < 20) throw new Error("No se detectó suficiente texto. Mejore el contraste, recorte o repita la foto.");
      setStep("integrity", "running"); const h = await sha256Hex(t); setStep("integrity", "done", h.slice(0, 16) + "…");
      setStep("agents", "running"); setPct(0);
      const name = `captura-${new Date().toISOString().slice(0, 10)}`;
      if (mode === "transient") {
        const r = await fetch("/api/scan/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t, name }) });
        const j = await r.json(); if (!r.ok) throw new Error(j.error ?? "No se pudo analizar.");
        setAnalysis(j.analysis as Analysis);
      } else {
        const fd = new FormData(); fd.set("file", new File([t], `${name}.txt`, { type: "text/plain" })); fd.set("mode", "deterministic");
        const r = await fetch("/api/analyze", { method: "POST", body: fd, signal: ac.signal });
        if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error ?? "No se pudo analizar.");
        const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ""; let id = "";
        for (;;) { const { done, value } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue; const ev = JSON.parse(line); if (ev.t === "error") throw new Error(ev.error); if (ev.t === "done") id = ev.id; } }
        if (!id) throw new Error("El análisis no devolvió resultado.");
        setStep("agents", "done"); setStep("result", "done", "guardado en su cuenta"); router.push(after ? after(id) : `/review/${id}`); return;
      }
      setStep("agents", "done", "motor determinista"); setStep("result", "done", "no se guardó nada en el servidor");
    } catch (e) {
      const m = e instanceof DOMException && e.name === "AbortError" ? "Proceso cancelado." : e instanceof Error ? e.message : "Error inesperado.";
      setMsg(m); setSteps((all) => all.map((s) => (s.state === "running" ? { ...s, state: "error" as const } : s)));
    } finally { setBusy(false); abort.current = null; }
  }

  return (
    <div className="space-y-4" data-testid="scanner">
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className={`panel space-y-3 p-4 ${drag ? "ring-2 ring-turquoise" : ""}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); void onFiles(e.dataTransfer.files); }} data-testid="scan-drop">
          <p className="rounded border border-dashed border-gold/30 p-3 text-center text-xs text-silver/70">Arrastre aquí PDF, DOCX, TXT, JPG o PNG · o use los botones · hasta {LIMITS.maxPages} fotografías por captura</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Origen del documento">
            <button type="button" className="btn-gold flex items-center gap-2" onClick={startCam} disabled={busy} data-testid="cam-start"><Camera size={16} aria-hidden /> Tomar fotografía</button>
            <label className="btn-ghost flex cursor-pointer items-center gap-2"><ScanLine size={16} aria-hidden /> Escanear con el dispositivo
              <input type="file" accept="image/*" capture="environment" className="sr-only" data-testid="scan-device" onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} /></label>
            <label className="btn-ghost flex cursor-pointer items-center gap-2"><FileUp size={16} aria-hidden /> Cargar archivo (PDF, DOCX, TXT, JPG, PNG)
              <input type="file" accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,text/plain,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple className="sr-only" data-testid="scan-file" onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} /></label>
          </div>
          {cam === "on" && (
            <div className="relative overflow-hidden rounded-lg border border-gold/40 bg-black">
              <video ref={video} playsInline muted className="max-h-[50vh] w-full object-contain" data-testid="cam-video" aria-label="Vista previa de la cámara" />
              <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2">
                <button type="button" className="btn-gold" onClick={capture} data-testid="cam-capture">Capturar página</button>
                <button type="button" className="btn-ghost" onClick={stopCam} data-testid="cam-stop"><X size={14} aria-hidden /> Cerrar cámara</button>
              </div>
            </div>
          )}
          {pages.length > 0 && (
            <div className="space-y-3">
              <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Páginas capturadas" data-testid="pages">
                {pages.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setSel(p.id)} className={`relative block rounded border ${sel === p.id ? "border-turquoise" : "border-gold/30"}`} aria-label={`Página ${i + 1}`} data-testid="page-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.thumb} alt={`Página ${i + 1}`} className="h-24 w-auto rounded" />
                      <span className="absolute left-1 top-1 rounded bg-black/70 px-1 text-xs">{i + 1}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {cur && (
                <div className="grid gap-2 rounded border border-gold/20 p-3 text-xs sm:grid-cols-2" data-testid="page-tools">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn-ghost flex items-center gap-1 px-2 py-1" onClick={() => patch(cur.id, (e) => ({ ...e, rotate: (((e.rotate + 90) % 360) as PageEdit["rotate"]) }))} data-testid="rotate"><RotateCw size={14} aria-hidden /> Rotar</button>
                    <button type="button" className="btn-ghost flex items-center gap-1 px-2 py-1" onClick={() => remove(cur.id)} data-testid="retake"><Trash2 size={14} aria-hidden /> Repetir / quitar</button>
                  </div>
                  <label className="flex items-center gap-2"><Contrast size={14} aria-hidden /> Contraste
                    <input type="range" min={0.8} max={2.2} step={0.1} value={cur.edit.contrast} onChange={(e) => patch(cur.id, (x) => ({ ...x, contrast: Number(e.target.value) }))} aria-label="Contraste" data-testid="contrast" /></label>
                  {(["l", "r", "t", "b"] as const).map((k) => (
                    <label key={k} className="flex items-center gap-2">Recorte {{ l: "izq.", r: "der.", t: "sup.", b: "inf." }[k]}
                      <input type="range" min={0} max={40} step={1} value={cur.edit.crop[k]} onChange={(e) => patch(cur.id, (x) => ({ ...x, crop: { ...x.crop, [k]: Number(e.target.value) } }))} aria-label={`Recorte ${k}`} /></label>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-ghost flex items-center gap-2" onClick={makePdf} disabled={busy} data-testid="to-pdf"><FileDown size={14} aria-hidden /> Convertir a PDF</button>
                {pdfUrl && <a href={pdfUrl} download="captura-ixbal.pdf" className="btn-gold" data-testid="pdf-link">Descargar PDF</a>}
              </div>
            </div>
          )}
          {docFile && <div className="space-y-2" data-testid="doc-preview"><p className="text-xs text-silver">Documento: <strong>{docFile.name}</strong> · {(docFile.size / 1024).toFixed(0)} KB <button type="button" className="ml-2 text-turquoise underline" onClick={() => { setDocFile(null); setDocBytes(null); }}>quitar</button></p>{docBytes ? <PdfViewer data={docBytes} /> : <p className="text-xs text-silver/60">Vista previa no disponible para DOCX; se mostrará el texto extraído junto a los hallazgos.</p>}</div>}
          {text && !pages.length && !docFile && <p className="text-xs text-silver">Texto listo ({text.length} caracteres).</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn-gold px-6 py-3 text-base tracking-wide" onClick={run} disabled={busy || (!pages.length && !text && !docFile)} data-testid="scan-run">ESCANEAR DOCUMENTO</button>
            {busy && <button type="button" className="btn-ghost" onClick={() => abort.current?.abort()} data-testid="scan-cancel">Cancelar</button>}
          </div>
          {msg && <p role="status" className="rounded border border-gold/30 p-2 text-sm text-gold-lum" data-testid="scan-msg">{msg}</p>}
          <p className="text-xs text-silver/70">El OCR se ejecuta en su navegador (Tesseract.js, español e inglés). {mode === "transient" ? "En esta sesión temporal nada se guarda en el servidor ni se comparte con otros visitantes." : "El texto extraído se analiza y se guarda en su cuenta privada."}</p>
        </div>
        <ScanRing steps={steps} busy={busy} pct={pct} />
      </div>
      {analysis && (
        <section aria-label="Resultados" data-testid="scan-result" className="space-y-2">
          <p className="rounded border border-turquoise/40 p-2 text-sm">Resultado del motor <strong>determinista</strong> sobre el texto extraído. Las decisiones quedan solo en su navegador. Una ausencia de hallazgos no significa que el documento sea jurídicamente seguro.</p>
          <ReviewView analysis={analysis} initialDecisions={{}} mode="demo" />
        </section>
      )}
    </div>
  );
}

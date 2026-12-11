"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileUp, Loader2, X } from "lucide-react";

const ACCEPT = ".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,text/plain,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
type Mode = "deterministic" | "local-private" | "hybrid";
type Providers = { ollama: { available: boolean; model: string; reason?: string }; claude: { available: boolean; model: string }; gemini: { available: boolean; model: string } };

const STAGE: Record<string, string> = {
  validated: "Archivo validado (tipo real y SHA-256)", extract: "Extrayendo texto", ocr: "OCR de páginas sin texto", analyze: "Ejecutando agentes",
  ai: "Consultando modelo", save: "Guardando el análisis",
};

export function UploadPanel({ maxMb }: { maxMb: number }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "info"; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [mode, setMode] = useState<Mode>("deterministic");
  const [consent, setConsent] = useState(false);
  const [providers, setProviders] = useState<Providers | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const ac = useRef<AbortController | null>(null);

  useEffect(() => { fetch("/api/providers").then((r) => (r.ok ? r.json() : null)).then(setProviders).catch(() => setProviders(null)); }, []);
  const ext = providers?.claude.available || providers?.gemini.available;

  function pick(f: File | undefined | null) {
    setMsg(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    if (!f) return setFile(null);
    if (f.size > maxMb * 1024 * 1024) { setFile(null); return setMsg({ kind: "err", text: `El archivo supera el límite de ${maxMb} MB.` }); }
    setFile(f);
    if (f.type.startsWith("image/")) setPreview(URL.createObjectURL(f));
  }

  async function run() {
    if (!file) return;
    setBusy(true); setMsg(null); setProgress(null);
    ac.current = new AbortController();
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("mode", mode); fd.append("externalConsent", String(mode === "hybrid" && consent));
      const r = await fetch("/api/analyze", { method: "POST", body: fd, signal: ac.current.signal });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error ?? "Error al procesar el documento."); }
      if (r.headers.get("content-type")?.includes("application/json")) { const j = await r.json(); return router.push(`/review/${j.id}`); } // duplicate
      const reader = r.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.t === "stage") setProgress(`${STAGE[ev.stage] ?? ev.stage}${ev.page ? ` — página ${ev.page}/${ev.of}` : ""}${ev.stage === "ai" ? (ev.provider ? ` (${ev.provider} · ${ev.model})` : ` — sin modelo: ${ev.reason ?? ""}`) : ""}`);
          else if (ev.t === "error") throw new Error(ev.error);
          else if (ev.t === "done") return router.push(`/review/${ev.id}`);
        }
      }
      throw new Error("El servidor cerró la conexión sin resultado.");
    } catch (e) {
      if ((e as Error).name === "AbortError") setMsg({ kind: "info", text: "Operación cancelada." });
      else setMsg({ kind: "err", text: (e as Error).message });
      setBusy(false);
    }
  }

  const modes: { id: Mode; title: string; desc: string; disabled?: boolean }[] = [
    { id: "deterministic", title: "Determinista (sin IA)", desc: "Solo reglas locales. Sin red ni modelos." },
    { id: "local-private", title: "Local privado", desc: providers ? (providers.ollama.available ? `Reglas + Ollama (${providers.ollama.model}) + verificación en fuentes oficiales (solo se consultan nombres de leyes y artículos).` : `Ollama no disponible (${providers.ollama.reason ?? "?"}): se usará solo lo determinista.`) : "Comprobando proveedores…" },
    { id: "hybrid", title: "Híbrido (proveedor externo autorizado)", desc: ext ? "Reglas + proveedor externo configurado. El texto del documento se enviaría fuera del equipo." : "Sin claves de Claude/Gemini configuradas.", disabled: !ext },
  ];

  return (
    <div className="space-y-4">
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        className={`panel grid place-items-center border-dashed p-10 text-center ${drag ? "border-turquoise" : ""}`} data-testid="dropzone">
        <FileUp className="mb-2 text-turquoise" aria-hidden />
        <p className="text-sm">Arrastra un documento aquí</p>
        <p className="text-xs text-silver/60">PDF (digital o escaneado), DOCX, TXT, JPG o PNG · máx. {maxMb} MB</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <label className="btn-ghost cursor-pointer">Seleccionar archivo
            <input type="file" accept={ACCEPT} className="sr-only" data-testid="file-input" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <label className="btn-ghost flex cursor-pointer items-center gap-1"><Camera size={16} aria-hidden /> Capturar con cámara
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      {file && (
        <div className="panel flex items-center gap-3 p-3 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="Vista previa del documento" className="h-16 w-16 rounded object-cover" /> : <FileUp aria-hidden />}
          <div className="min-w-0 flex-1"><p className="truncate">{file.name}</p><p className="text-xs text-silver/60">{(file.size / 1024).toFixed(1)} KB</p></div>
          <button aria-label="Quitar archivo" onClick={() => pick(null)} disabled={busy} className="p-1 text-silver"><X size={16} /></button>
        </div>
      )}

      <fieldset className="panel space-y-2 p-4" disabled={busy}>
        <legend className="px-2 text-xs text-silver/70">Modo de análisis</legend>
        {modes.map((m) => (
          <label key={m.id} className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${mode === m.id ? "border-turquoise" : "border-gold/20"} ${m.disabled ? "opacity-50" : ""}`}>
            <input type="radio" name="mode" value={m.id} checked={mode === m.id} disabled={m.disabled} onChange={() => setMode(m.id)} data-testid={`mode-${m.id}`} className="mt-1 accent-[#00D9D0]" />
            <span><span className="font-medium">{m.title}</span><br /><span className="text-xs text-silver/70">{m.desc}</span></span>
          </label>
        ))}
        {mode === "hybrid" && (
          <label className="flex gap-2 text-xs text-gold-lum"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Autorizo expresamente enviar el contenido de este documento al proveedor externo configurado.</label>
        )}
      </fieldset>

      <div className="flex items-center gap-3">
        <button className="btn-gold flex items-center gap-2" disabled={!file || busy || (mode === "hybrid" && !consent)} onClick={run} data-testid="analyze">
          {busy && <Loader2 className="animate-spin" size={16} aria-hidden />}{busy ? "Procesando…" : "Analizar documento"}
        </button>
        {busy && <button className="btn-ghost" onClick={() => ac.current?.abort()}>Cancelar</button>}
      </div>
      {progress && <p role="status" className="text-sm text-turquoise" data-testid="progress">{progress}</p>}
      <p className="text-xs text-silver/60">Se valida el tipo real del archivo, se calcula su SHA-256 y el original se conserva sin cambios.</p>
      {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={`text-sm ${msg.kind === "err" ? "text-risk" : "text-gold-lum"}`}>{msg.text}</p>}
    </div>
  );
}

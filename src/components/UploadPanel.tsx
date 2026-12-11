"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileUp, Loader2, X } from "lucide-react";

const ACCEPT = ".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,text/plain,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function UploadPanel({ maxMb }: { maxMb: number }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "info"; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const ac = useRef<AbortController | null>(null);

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
    setBusy(true); setMsg(null);
    ac.current = new AbortController();
    try {
      const fd = new FormData(); fd.append("file", file);
      const r = await fetch("/api/analyze", { method: "POST", body: fd, signal: ac.current.signal });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Error al procesar el documento.");
      router.push(`/review/${j.id}`);
    } catch (e) {
      if ((e as Error).name === "AbortError") setMsg({ kind: "info", text: "Operación cancelada." });
      else setMsg({ kind: "err", text: (e as Error).message });
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        className={`panel grid place-items-center border-dashed p-10 text-center ${drag ? "border-turquoise" : ""}`}
        data-testid="dropzone"
      >
        <FileUp className="mb-2 text-turquoise" aria-hidden />
        <p className="text-sm">Arrastra un documento aquí</p>
        <p className="text-xs text-silver/60">PDF, DOCX, TXT, JPG o PNG · máx. {maxMb} MB</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <label className="btn-ghost cursor-pointer">
            Seleccionar archivo
            <input type="file" accept={ACCEPT} className="sr-only" data-testid="file-input" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <label className="btn-ghost flex cursor-pointer items-center gap-1">
            <Camera size={16} aria-hidden /> Capturar con cámara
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

      <div className="flex items-center gap-3">
        <button className="btn-gold flex items-center gap-2" disabled={!file || busy} onClick={run} data-testid="analyze">
          {busy && <Loader2 className="animate-spin" size={16} aria-hidden />}
          {busy ? "Procesando y analizando…" : "Analizar documento"}
        </button>
        {busy && <button className="btn-ghost" onClick={() => ac.current?.abort()}>Cancelar</button>}
      </div>
      <p className="text-xs text-silver/60">Se valida el tipo real del archivo, se calcula su SHA-256 y el original se conserva sin cambios. No se envía a ningún proveedor externo de IA.</p>
      {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={`text-sm ${msg.kind === "err" ? "text-risk" : "text-gold-lum"}`}>{msg.text}</p>}
    </div>
  );
}

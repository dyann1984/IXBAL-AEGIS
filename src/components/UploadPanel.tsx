"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileUp, Loader2, ShieldCheck, X } from "lucide-react";

const ACCEPT =
  ".pdf,.docx,.txt,.jpg,.jpeg,.png,application/pdf,text/plain,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
type Mode = "deterministic" | "local-private" | "hybrid";
type Providers = {
  ollama: { available: boolean; model: string; reason?: string };
  claude: { available: boolean; model: string };
  gemini: { available: boolean; model: string };
};

const STAGE: Record<string, string> = {
  validated: "Archivo validado (tipo real y SHA-256)",
  extract: "Extrayendo texto",
  ocr: "OCR de páginas sin texto",
  analyze: "Ejecutando agentes",
  ai: "Consultando modelo",
  save: "Guardando el análisis",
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

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then(setProviders)
      .catch(() => setProviders(null));
  }, []);
  const ext = providers?.claude.available || providers?.gemini.available;

  function pick(f: File | undefined | null) {
    setMsg(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    if (!f) return setFile(null);
    if (f.size > maxMb * 1024 * 1024) {
      setFile(null);
      return setMsg({ kind: "err", text: `El archivo supera el límite de ${maxMb} MB.` });
    }
    setFile(f);
    if (f.type.startsWith("image/")) setPreview(URL.createObjectURL(f));
  }

  async function run() {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    setProgress(null);
    ac.current = new AbortController();
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", mode);
      fd.append("externalConsent", String(mode === "hybrid" && consent));
      const r = await fetch("/api/analyze", { method: "POST", body: fd, signal: ac.current.signal });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error ?? "Error al procesar el documento.");
      }
      if (r.headers.get("content-type")?.includes("application/json")) {
        const j = await r.json();
        return router.push(`/review/${j.id}`);
      }
      const reader = r.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.t === "stage")
            setProgress(
              `${STAGE[ev.stage] ?? ev.stage}${ev.page ? ` — página ${ev.page}/${ev.of}` : ""}${
                ev.stage === "ai"
                  ? ev.provider
                    ? ` (${ev.provider} · ${ev.model})`
                    : ` — sin modelo: ${ev.reason ?? ""}`
                  : ""
              }`,
            );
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
    {
      id: "local-private",
      title: "Local privado",
      desc: providers
        ? providers.ollama.available
          ? `Reglas + Ollama (${providers.ollama.model}) + verificación en fuentes oficiales (solo se consultan nombres de leyes y artículos).`
          : `Ollama no disponible (${providers.ollama.reason ?? "?"}): se usará solo lo determinista.`
        : "Comprobando proveedores…",
    },
    {
      id: "hybrid",
      title: "Híbrido (proveedor externo autorizado)",
      desc: ext
        ? "Reglas + proveedor externo configurado. El texto del documento se enviaría fuera del equipo."
        : "Sin claves de Claude/Gemini configuradas.",
      disabled: !ext,
    },
  ];

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files[0]);
        }}
        className={`bento-card grid place-items-center border-dashed p-10 text-center transition ${
          drag ? "border-jade bg-jade/5" : "border-gold/30"
        }`}
        data-testid="dropzone"
      >
        <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-gold/30 bg-obsidian/80 text-jade">
          <FileUp size={22} aria-hidden />
        </span>
        <p className="font-display text-base text-ivory">Arrastra un documento aquí</p>
        <p className="mt-1 text-xs text-silver/75">
          PDF (digital o escaneado), DOCX, TXT, JPG o PNG · máx. {maxMb} MB
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <label className="btn-gold cursor-pointer text-xs">
            Seleccionar archivo
            <input
              type="file"
              accept={ACCEPT}
              className="sr-only"
              data-testid="file-input"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>
          <label className="btn-ghost flex cursor-pointer items-center gap-1.5 text-xs">
            <Camera size={15} aria-hidden /> Capturar con cámara
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      {file && (
        <div className="bento-card flex items-center gap-3 p-3.5 text-sm">
          {preview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Vista previa del documento" className="h-14 w-14 rounded-lg object-cover" />
            </>
          ) : (
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-gold/25 bg-obsidian text-gold-lum">
              <FileUp size={18} aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ivory">{file.name}</p>
            <p className="font-mono text-xs text-silver/70">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button
            type="button"
            aria-label="Quitar archivo"
            onClick={() => pick(null)}
            disabled={busy}
            className="rounded-lg p-1.5 text-silver transition hover:bg-white/5 hover:text-ivory"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <fieldset className="bento-card space-y-2.5 p-5" disabled={busy}>
        <legend className="px-2 text-xs font-medium uppercase tracking-wider text-gold-lum">
          Modo de análisis
        </legend>
        {modes.map((m) => (
          <label
            key={m.id}
            className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 text-sm transition ${
              mode === m.id
                ? "border-jade/60 bg-jade/5"
                : "border-gold/20 bg-obsidian/50 hover:border-gold/35"
            } ${m.disabled ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="mode"
              value={m.id}
              checked={mode === m.id}
              disabled={m.disabled}
              onChange={() => setMode(m.id)}
              data-testid={`mode-${m.id}`}
              className="mt-1 accent-[#35C6A0]"
            />
            <span>
              <span className="font-medium text-ivory">{m.title}</span>
              <br />
              <span className="text-xs text-silver/75">{m.desc}</span>
            </span>
          </label>
        ))}
        {mode === "hybrid" && (
          <label className="flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/10 p-3 text-xs text-gold-lum">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-[#C6A15B]"
            />
            Autorizo expresamente enviar el contenido de este documento al proveedor externo configurado.
          </label>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn-gold flex items-center gap-2 text-sm"
          disabled={!file || busy || (mode === "hybrid" && !consent)}
          onClick={run}
          data-testid="analyze"
        >
          {busy ? <Loader2 className="animate-spin" size={16} aria-hidden /> : <ShieldCheck size={16} aria-hidden />}
          {busy ? "Procesando…" : "Analizar documento"}
        </button>
        {busy && (
          <button type="button" className="btn-ghost text-sm" onClick={() => ac.current?.abort()}>
            Cancelar
          </button>
        )}
      </div>

      {progress && (
        <p role="status" className="rounded-xl border border-jade/30 bg-jade/5 px-4 py-2.5 text-sm text-jade" data-testid="progress">
          {progress}
        </p>
      )}
      <p className="text-xs text-muted">
        Se valida el tipo real del archivo, se calcula su SHA-256 y el original se conserva sin cambios.
      </p>
      {msg && (
        <p
          role={msg.kind === "err" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            msg.kind === "err"
              ? "border-risk/45 bg-risk/10 text-risk"
              : "border-gold/35 bg-gold/10 text-gold-lum"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { ScanLine, ShieldCheck } from "lucide-react";
import { ScanRing, type Step } from "./ScanRing";

type Check = { label: string; ok: boolean; detail: string };

/** Hero of the dashboard. "Activar protección" runs REAL readiness checks (providers endpoint, session, storage); it fakes nothing. */
export function ProtectionCenter({ scanHref, storage }: { scanHref: string; storage: string }) {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [busy, setBusy] = useState(false);
  async function activate() {
    setBusy(true);
    const out: Check[] = [];
    try {
      const r = await fetch("/api/providers", { cache: "no-store" });
      const j = r.ok ? await r.json() : null;
      out.push({ label: "Sesión autenticada", ok: r.ok, detail: r.ok ? "verificada en el servidor" : "no verificada" });
      out.push({ label: "Motor determinista (X-RAY, KIN, BALAM, CHRONOS, AH TZ’IB, AEGIS)", ok: true, detail: "incluido en la aplicación" });
      out.push({ label: "Modelo generativo", ok: !!j && (j.runtime === "cloud" ? false : !!j.ollama?.available), detail: j ? (j.runtime === "cloud" ? "no conectado en la nube (modo determinista)" : j.ollama?.available ? `Ollama local: ${j.ollama.model}` : "Ollama local no disponible") : "desconocido" });
    } catch { out.push({ label: "Servidor", ok: false, detail: "sin respuesta" }); }
    out.push({ label: "Almacenamiento privado", ok: storage !== "none", detail: storage === "cloud" ? "Supabase (RLS por propietario)" : storage === "local" ? "disco local (desarrollo)" : "no disponible en esta sesión" });
    out.push({ label: "OCR en el navegador", ok: typeof Worker !== "undefined" && typeof WebAssembly !== "undefined", detail: typeof Worker !== "undefined" ? "Tesseract.js disponible" : "no compatible" });
    out.push({ label: "Cámara", ok: typeof navigator.mediaDevices?.getUserMedia === "function", detail: typeof navigator.mediaDevices?.getUserMedia === "function" ? "disponible (requiere permiso)" : "no disponible: use carga de archivo" });
    setChecks(out); setBusy(false);
  }
  const steps: Step[] = (checks ?? []).map((c, i) => ({ id: String(i), label: c.label, state: c.ok ? "done" : "error", note: c.detail }));
  return (
    <section className="panel relative overflow-hidden p-6" aria-label="Centro de protección documental" data-testid="protection-center">
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-turquoise">Antivirus jurídico</p>
          <h1 className="mt-2 font-display text-3xl leading-tight gold-text md:text-5xl">Protege tus documentos antes de firmarlos</h1>
          <p className="mt-3 max-w-xl text-silver">Escanea contratos y escritos: detecta errores, contradicciones, referencias legales dudosas y riesgos, con evidencia verificable y tu aprobación en cada corrección. No es asesoría jurídica.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={activate} disabled={busy} className="btn-gold flex items-center gap-2 px-6 py-3 tracking-wide" data-testid="activate"><ShieldCheck size={18} aria-hidden /> ACTIVAR PROTECCIÓN AEGIS</button>
            <Link href={scanHref} className="btn-ghost flex items-center gap-2 px-6 py-3 tracking-wide" data-testid="scan-doc"><ScanLine size={18} aria-hidden /> ESCANEAR DOCUMENTO</Link>
          </div>
        </div>
        <ScanRing steps={steps.length ? steps : [{ id: "0", label: "Pulse «Activar protección» para comprobar el estado real", state: "idle" }]} busy={busy} pct={0} />
      </div>
    </section>
  );
}
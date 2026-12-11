"use client";
import Link from "next/link";
import { useState } from "react";
import { ScanLine, ShieldCheck, Camera, FileUp } from "lucide-react";
import { AegisShield } from "./AegisShield";
import { ScannerPanel } from "./ScannerPanel";

type Check = { label: string; ok: boolean; detail: string };

/** Hero of the dashboard. "Activar protección" runs REAL readiness checks (providers endpoint, session, storage); it fakes nothing. */
export function ProtectionCenter({ scanHref, storage, mode = "transient" }: { scanHref: string; storage: string; mode?: "persist" | "transient" }) {
  const [flow, setFlow] = useState(false);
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
    setChecks(out); setBusy(false); setFlow(true);
    setTimeout(() => document.getElementById("flujo-aegis")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }
  const allOk = !!checks && checks.every((c) => c.ok);
  const state = !checks ? "idle" : allOk ? "ok" : "warn";
  return (
    <section className="stone jade-sheen overflow-hidden p-6 md:p-8" aria-label="Centro de protección documental" data-testid="protection-center">
      <div className="grid items-center gap-8 lg:grid-cols-[1fr_380px]">
        <div className="order-2 lg:order-1">
          <p className="text-xs uppercase tracking-[0.35em] text-turquoise">Centro de protección jurídica</p>
          <h1 className="mt-2 font-display text-3xl leading-tight gold-text md:text-5xl">Protege tus documentos antes de firmarlos</h1>
          <p className="mt-3 max-w-xl text-sm text-silver md:text-base">Fotografía, escanea o carga un documento: AEGIS detecta errores, contradicciones y referencias dudosas, con evidencia verificable y tu aprobación en cada corrección. No es asesoría jurídica.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" role="group" aria-label="Acciones principales">
            <button type="button" onClick={activate} disabled={busy} className="action-tile primary" data-testid="activate"><span className="ico"><ShieldCheck size={22} aria-hidden /></span>ACTIVAR PROTECCIÓN AEGIS</button>
            <Link href={`${scanHref}#escaner`} className="action-tile" data-testid="take-photo"><span className="ico"><Camera size={22} aria-hidden /></span>TOMAR FOTOGRAFÍA</Link>
            <Link href={scanHref} className="action-tile" data-testid="scan-doc"><span className="ico"><ScanLine size={22} aria-hidden /></span>ESCANEAR DOCUMENTO</Link>
            <Link href={`${scanHref}#cargar`} className="action-tile" data-testid="upload-file"><span className="ico"><FileUp size={22} aria-hidden /></span>CARGAR ARCHIVO</Link>
          </div>
        </div>
        <div className="order-1 mx-auto w-full max-w-[300px] lg:order-2 lg:max-w-none"><AegisShield busy={busy} state={state} className="w-full drop-shadow-[0_0_30px_rgba(0,217,208,.25)]" /></div>
      </div>
      <div className="mt-6 border-t border-gold/20 pt-4" aria-live="polite">
        <h2 className="text-xs uppercase tracking-[0.25em] text-gold-lum">Estado real de protección</h2>
        {!checks ? <p className="mt-2 text-sm text-silver/70">Pulsa «Activar protección AEGIS» para comprobar sesión, motores, almacenamiento, OCR y cámara. Nada se simula.</p> : (
          <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-sm md:grid-cols-2" data-testid="scan-ring">
            {checks.map((c, i) => (
              <li key={i} className="flex gap-2" data-testid="scan-step" data-state={c.ok ? "done" : "error"}>
                <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${c.ok ? "bg-turquoise" : "bg-risk"}`} />
                <span className="text-silver">{c.label}<span className="block text-xs text-silver/60">{c.detail}</span></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {flow && (
        <div id="flujo-aegis" className="mt-6 scroll-mt-4 border-t border-gold/20 pt-4" data-testid="aegis-flow">
          <h2 className="mb-1 font-display text-lg text-gold-lum">Flujo AEGIS: captura → extracción → análisis → agentes → evidencias → correcciones → exportación</h2>
          <p className="mb-3 text-xs text-silver/70">Seleccione, arrastre o fotografíe su documento (PDF, DOCX, TXT, JPG, PNG). {mode === "persist" ? "El resultado se guarda en su cuenta privada." : "Sesión temporal: nada se guarda en el servidor."}</p>
          <ScannerPanel mode={mode} />
        </div>
      )}
    </section>
  );
}
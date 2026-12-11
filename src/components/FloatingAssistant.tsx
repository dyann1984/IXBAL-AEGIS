"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Minus, Send, Trash2, X } from "lucide-react";
import { AgentAvatar } from "./AgentAvatar";

type Msg = { role: "user" | "assistant"; text: string; meta?: string; cites?: { id: string; label: string }[] };
const SUGGEST = {
  es: ["¿Qué errores tiene mi documento?", "¿Por qué esta cláusula representa un riesgo?", "¿Qué artículo respalda esta observación?", "¿Cómo puedo corregirlo?", "¿Qué fechas debo revisar?"],
  en: ["What errors does my document have?", "Why is this clause a risk?", "Which article backs this observation?", "How can I fix it?", "Which dates should I review?"],
};

/** IXBAL assistant: grounded in the open analysis (IXBAL CORE findings + HELIOS retrieval). Local model only; history lives in sessionStorage. */
export function FloatingAssistant({ lang: initial }: { lang: "es" | "en" }) {
  const path = usePathname();
  const [qid, setQid] = useState<string | null>(null);
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("id"); setQid(q && /^[0-9a-f-]{36}$/.test(q) ? q : null); }, [path]);
  const analysisId = /^\/review\/([0-9a-f-]{36})$/.exec(path)?.[1] ?? qid;
  const [prov, setProv] = useState<{ ollama?: { available: boolean }; claude?: { available: boolean }; gemini?: { available: boolean } } | null>(null);
  const noModel = !!prov && !prov.ollama?.available && !prov.claude?.available && !prov.gemini?.available;
  const [lang, setLang] = useState<"es" | "en">(initial);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [useModel, setUseModel] = useState(true);
  const end = useRef<HTMLDivElement>(null);
  const key = `ixbal-chat-${analysisId}`;
  const es = lang === "es";
  useEffect(() => { if (open && !prov) fetch("/api/providers", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setProv).catch(() => setProv(null)); }, [open, prov]);

  useEffect(() => { const s = analysisId ? sessionStorage.getItem(key) : null; setMsgs(s ? JSON.parse(s) : []); }, [analysisId, key]);
  useEffect(() => { if (analysisId) sessionStorage.setItem(key, JSON.stringify(msgs)); end.current?.scrollIntoView(); }, [msgs, analysisId, key]);

  async function send(q: string) {
    if (!q.trim() || !analysisId || busy) return;
    setMsgs((m) => [...m, { role: "user", text: q }]); setText(""); setBusy(true);
    try {
      const ask = (m: boolean) => fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ analysisId, message: q, lang, useModel: m }) });
      let r = await ask(useModel);
      let j = await r.json();
      // Daily model quota reached: answer deterministically from the findings instead of failing (no simulated AI).
      if (r.status === 429 && j.code === "AI_QUOTA") { r = await ask(false); j = await r.json(); if (r.ok) j.note = es ? "Límite diario del modelo alcanzado: respuesta determinista basada en los hallazgos." : "Daily model limit reached: deterministic answer based on the findings."; }
      if (!r.ok) throw new Error(j.error ?? "error");
      const meta = j.engine === "model" ? `${j.provider} · ${j.model}` : es ? "sin modelo (determinista)" : "no model (deterministic)";
      setMsgs((m) => [...m, { role: "assistant", text: j.answer + (j.note ? `\n\n(${j.note})` : ""), meta: j.abstained ? (es ? "abstención · " : "abstained · ") + meta : meta, cites: j.citations }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", text: es ? `No pude responder: ${(e as Error).message}` : `I could not answer: ${(e as Error).message}`, meta: "error" }]);
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <section aria-label="IXBAL" style={{ backgroundColor: "#04161a" }} className="stone flex max-h-[80vh] w-[min(94vw,390px)] flex-col overflow-hidden shadow-[0_0_60px_-12px_rgba(0,217,208,.55)]" data-testid="assistant">
          <header className="flex items-center justify-between border-b border-gold/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="rounded-full shadow-[0_0_18px_rgba(0,217,208,.5)]"><AgentAvatar agent="ixbal" size={52} /></span>
              <div><p className="text-sm font-semibold">IXBAL</p><p className="text-[11px] text-silver/70">{es ? "Asistente de análisis (no es abogada)" : "Analysis assistant (not a lawyer)"}</p><p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-turquoise" data-testid="chat-mode"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${useModel ? "bg-turquoise" : "bg-silver/50"}`} />{useModel ? (es ? "Modo: modelo local si está disponible; si no, determinista" : "Mode: local model if available, else deterministic") : (es ? "Modo: determinista (sin modelo)" : "Mode: deterministic (no model)")}</p></div>
            </div>
            <div className="flex gap-1">
              <button aria-label={es ? "Borrar historial" : "Clear history"} onClick={() => { setMsgs([]); if (analysisId) sessionStorage.removeItem(key); }} className="p-1 text-silver hover:text-warm"><Trash2 size={15} /></button>
              <button aria-label={es ? "Minimizar" : "Minimize"} onClick={() => setOpen(false)} className="p-1 text-silver hover:text-warm"><Minus size={16} /></button>
              <button aria-label={es ? "Cerrar" : "Close"} onClick={() => setOpen(false)} className="p-1 text-silver hover:text-warm"><X size={16} /></button>
            </div>
          </header>
          <div className="flex items-center gap-3 border-b border-gold/10 px-4 py-2 text-[11px] text-silver/70">
            <select value={lang} onChange={(e) => setLang(e.target.value as "es" | "en")} aria-label="Idioma" className="rounded bg-obsidian px-1"><option value="es">ES</option><option value="en">EN</option></select>
            <label className="flex items-center gap-1"><input type="checkbox" checked={useModel} onChange={(e) => setUseModel(e.target.checked)} />{es ? "Usar modelo local" : "Use local model"}</label>
          </div>
          {noModel && <p role="status" className="border-b border-gold/20 bg-gold/10 px-4 py-2 text-[11px] text-gold-lum" data-testid="chat-no-model">{es ? "Sin modelo generativo conectado: falta ANTHROPIC_API_KEY o GEMINI_API_KEY (o un Ollama local). Respondo solo con los hallazgos y evidencias del análisis (modo determinista); no simulo IA." : "No generative model connected: ANTHROPIC_API_KEY or GEMINI_API_KEY (or a local Ollama) is missing. I answer only from the analysis findings and evidence (deterministic); no simulated AI."}</p>}
          <div className="flex-1 space-y-3 overflow-auto bg-[radial-gradient(circle_at_50%_0%,rgba(0,217,208,.08),transparent_60%)] p-4 text-sm" data-testid="chat-log">
            {!analysisId && <p className="text-silver">{es ? "Abre un análisis (Mis documentos o un agente con documento seleccionado) para preguntarme sobre sus hallazgos y evidencias. Solo respondo con base en documentos que tú autorizaste." : "Open an analysis to ask about its findings and evidence. I only answer from documents you authorised."}</p>}
            {analysisId && msgs.length === 0 && <div className="space-y-1">{SUGGEST[lang].map((s) => <button key={s} onClick={() => send(s)} className="block w-full rounded border border-gold/30 px-2 py-1 text-left text-xs text-silver hover:bg-white/5">{s}</button>)}</div>}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-8 rounded-lg bg-gold/15 p-2" : "mr-4 rounded-lg border border-turquoise/30 p-2"} data-testid={m.role === "assistant" ? "assistant-msg" : undefined}>
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.cites && m.cites.length > 0 && <p className="mt-1 text-[11px] text-turquoise">{es ? "Fuentes" : "Sources"}: {m.cites.map((c) => c.label).join(" · ")}</p>}
                {m.meta && <p className="mt-1 text-[10px] text-silver/50">{m.meta}</p>}
              </div>
            ))}
            {busy && <p className="text-xs text-silver/60">{es ? "Pensando (puede tardar con el modelo local)…" : "Thinking (local model may be slow)…"}</p>}
            <div ref={end} />
          </div>
          <form className="flex gap-2 border-t border-gold/20 p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} disabled={!analysisId || busy} maxLength={500} className="field" placeholder={es ? "Pregunta sobre este documento…" : "Ask about this document…"} aria-label={es ? "Mensaje" : "Message"} data-testid="chat-input" />
            <button className="btn-gold px-3" disabled={!analysisId || busy} aria-label={es ? "Enviar" : "Send"} data-testid="chat-send"><Send size={16} /></button>
          </form>
          <p className="px-4 pb-2 text-[10px] text-silver/50">{es ? "No es asesoría jurídica. El chat solo usa el modelo local; el documento no sale de tu equipo." : "Not legal advice. Chat uses the local model only; the document stays on your machine."}</p>
        </section>
      ) : (
        <button onClick={() => setOpen(true)} aria-label={es ? "Abrir asistente IXBAL" : "Open IXBAL assistant"} className="group relative flex flex-col items-center" data-testid="assistant-open">
          <span className="absolute inset-0 -m-1 animate-pulse rounded-full bg-turquoise/20 blur-md" aria-hidden />
          <span className="relative rounded-full shadow-[0_0_24px_rgba(0,217,208,.45)] transition group-hover:scale-105"><AgentAvatar agent="ixbal" size={64} /></span>
          <span className="relative mt-0.5 rounded bg-black/70 px-1.5 text-[10px] tracking-widest text-gold-lum">IXBAL</span>
        </button>
      )}
    </div>
  );
}

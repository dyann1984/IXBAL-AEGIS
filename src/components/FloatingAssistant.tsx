"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Minus, Send, Trash2, X } from "lucide-react";

type Msg = { role: "user" | "assistant"; text: string; meta?: string; cites?: { id: string; label: string }[] };
const SUGGEST = {
  es: ["¿Cuál es el hallazgo más grave?", "Explica la cita legal marcada", "¿Qué evidencia respalda los hallazgos?"],
  en: ["What is the most serious finding?", "Explain the flagged legal citation", "What evidence backs the findings?"],
};

/** IXBAL assistant: grounded in the open analysis (IXBAL CORE findings + HELIOS retrieval). Local model only; history lives in sessionStorage. */
export function FloatingAssistant({ lang: initial }: { lang: "es" | "en" }) {
  const path = usePathname();
  const analysisId = /^\/review\/([0-9a-f-]{36})$/.exec(path)?.[1] ?? null;
  const [lang, setLang] = useState<"es" | "en">(initial);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [useModel, setUseModel] = useState(true);
  const end = useRef<HTMLDivElement>(null);
  const key = `ixbal-chat-${analysisId}`;
  const es = lang === "es";

  useEffect(() => { const s = analysisId ? sessionStorage.getItem(key) : null; setMsgs(s ? JSON.parse(s) : []); }, [analysisId, key]);
  useEffect(() => { if (analysisId) sessionStorage.setItem(key, JSON.stringify(msgs)); end.current?.scrollIntoView(); }, [msgs, analysisId, key]);

  async function send(q: string) {
    if (!q.trim() || !analysisId || busy) return;
    setMsgs((m) => [...m, { role: "user", text: q }]); setText(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ analysisId, message: q, lang, useModel }) });
      const j = await r.json();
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
        <section aria-label="IXBAL" className="panel flex max-h-[80vh] w-[min(94vw,380px)] flex-col overflow-hidden" data-testid="assistant">
          <header className="flex items-center justify-between border-b border-gold/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/60 bg-gradient-to-b from-petrol to-obsidian" aria-hidden>
                <svg viewBox="0 0 40 40" className="h-8 w-8"><circle cx="20" cy="15" r="7" fill="#D8C9A8" /><path d="M9 15c0-8 6-11 11-11s11 3 11 11c-2-4-5-6-11-6s-9 2-11 6z" fill="#0A292C" stroke="#D4AF37" strokeWidth="1" /><path d="M10 38c1-9 5-12 10-12s9 3 10 12z" fill="#061D20" stroke="#D4AF37" strokeWidth="1" /><path d="M13 8l7-5 7 5" fill="none" stroke="#00D9D0" strokeWidth="1.2" /></svg>
              </span>
              <div><p className="text-sm font-semibold">IXBAL</p><p className="text-[11px] text-silver/70">{es ? "Asistente de análisis (no es abogada)" : "Analysis assistant (not a lawyer)"}</p></div>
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
          <div className="flex-1 space-y-3 overflow-auto p-4 text-sm" data-testid="chat-log">
            {!analysisId && <p className="text-silver">{es ? "Abre un análisis (Mis documentos) para preguntarme sobre sus hallazgos y evidencias. Solo respondo con base en documentos que tú autorizaste." : "Open an analysis to ask about its findings and evidence. I only answer from documents you authorised."}</p>}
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
        <button onClick={() => setOpen(true)} aria-label={es ? "Abrir asistente IXBAL" : "Open IXBAL assistant"} className="btn-gold flex items-center gap-2 rounded-full shadow-lg" data-testid="assistant-open">
          <MessageCircle size={18} /> IXBAL
        </button>
      )}
    </div>
  );
}

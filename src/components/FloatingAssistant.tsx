"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Minus, Send, Trash2, X, Sparkles } from "lucide-react";

type Msg = {
  role: "user" | "assistant";
  text: string;
  meta?: string;
  cites?: { id: string; label: string }[];
};

const SUGGEST = {
  es: [
    "¿Cuál es el hallazgo más grave?",
    "Explica la cita legal marcada",
    "¿Qué evidencia respalda los hallazgos?",
  ],
  en: [
    "What is the most serious finding?",
    "Explain the flagged legal citation",
    "What evidence backs the findings?",
  ],
};

/**
 * IXBAL floating assistant: bottom-right corner only (never in sidebar).
 * Grounded in the open analysis; local model only; minimizable without obstructing legal work.
 */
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

  useEffect(() => {
    const s = analysisId ? sessionStorage.getItem(key) : null;
    setMsgs(s ? JSON.parse(s) : []);
  }, [analysisId, key]);

  useEffect(() => {
    if (analysisId) sessionStorage.setItem(key, JSON.stringify(msgs));
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, analysisId, key]);

  async function send(q: string) {
    if (!q.trim() || !analysisId || busy) return;
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setText("");
    setBusy(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ analysisId, message: q, lang, useModel }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "error");
      const meta =
        j.engine === "model"
          ? `${j.provider} · ${j.model}`
          : es
            ? "sin modelo (determinista)"
            : "no model (deterministic)";
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          text: j.answer + (j.note ? `\n\n(${j.note})` : ""),
          meta: j.abstained ? (es ? "abstención · " : "abstained · ") + meta : meta,
          cites: j.citations,
        },
      ]);
    } catch (e) {
      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          text: es
            ? `No pude responder: ${(e as Error).message}`
            : `I could not answer: ${(e as Error).message}`,
          meta: "error",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <section
          aria-label="IXBAL"
          className="panel flex max-h-[78vh] w-[min(94vw,390px)] flex-col overflow-hidden border-gold/35 shadow-2xl"
          data-testid="assistant"
        >
          <header className="flex items-center justify-between border-b border-gold/20 bg-deep/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/55 bg-gradient-to-b from-petrol to-obsidian shadow-inner"
                aria-hidden
              >
                <svg viewBox="0 0 40 40" className="h-8 w-8">
                  <circle cx="20" cy="15" r="7" fill="#E5D5B5" />
                  <path
                    d="M9 15c0-8 6-11 11-11s11 3 11 11c-2-4-5-6-11-6s-9 2-11 6z"
                    fill="#10141C"
                    stroke="#C6A15B"
                    strokeWidth="1"
                  />
                  <path
                    d="M10 38c1-9 5-12 10-12s9 3 10 12z"
                    fill="#080B10"
                    stroke="#C6A15B"
                    strokeWidth="1"
                  />
                  <path d="M13 8l7-5 7 5" fill="none" stroke="#35C6A0" strokeWidth="1.2" />
                </svg>
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display text-sm font-semibold tracking-wider text-gold-lum">
                    IXBAL
                  </p>
                  <span className="h-1.5 w-1.5 rounded-full bg-jade" aria-hidden />
                </div>
                <p className="text-[11px] text-silver/80">
                  {es ? "Asistente de análisis (no es abogada)" : "Analysis assistant (not a lawyer)"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={es ? "Borrar historial" : "Clear history"}
                onClick={() => {
                  setMsgs([]);
                  if (analysisId) sessionStorage.removeItem(key);
                }}
                className="rounded-lg p-1.5 text-silver transition hover:bg-white/5 hover:text-ivory"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                aria-label={es ? "Minimizar" : "Minimize"}
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-silver transition hover:bg-white/5 hover:text-ivory"
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                aria-label={es ? "Cerrar" : "Close"}
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-silver transition hover:bg-white/5 hover:text-ivory"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="flex items-center justify-between border-b border-gold/10 bg-obsidian/60 px-4 py-2 text-[11px] text-silver">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as "es" | "en")}
              aria-label="Idioma"
              className="rounded-md border border-gold/25 bg-deep px-1.5 py-0.5 text-ivory"
            >
              <option value="es">ES</option>
              <option value="en">EN</option>
            </select>
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={useModel}
                onChange={(e) => setUseModel(e.target.checked)}
                className="accent-[#35C6A0]"
              />
              {es ? "Usar modelo local" : "Use local model"}
            </label>
          </div>

          <div className="flex-1 space-y-3 overflow-auto p-4 text-sm" data-testid="chat-log">
            {!analysisId && (
              <div className="rounded-xl border border-gold/20 bg-obsidian/60 p-3 text-xs leading-relaxed text-silver">
                <p className="mb-1 flex items-center gap-1.5 font-medium text-gold-lum">
                  <Sparkles size={13} className="text-jade" aria-hidden />
                  {es ? "Asistente contextual" : "Contextual assistant"}
                </p>
                {es
                  ? "Abre un análisis (Mis documentos) para preguntarme sobre sus hallazgos y evidencias. Solo respondo con base en documentos que tú autorizaste."
                  : "Open an analysis (My documents) to ask about its findings and evidence. I only answer from documents you authorised."}
              </div>
            )}
            {analysisId && msgs.length === 0 && (
              <div className="space-y-1.5">
                {SUGGEST[lang].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="block w-full rounded-xl border border-gold/25 bg-obsidian/50 px-3 py-2 text-left text-xs text-silver transition hover:border-jade/50 hover:text-ivory"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-8 rounded-xl border border-gold/25 bg-gold/12 p-2.5 text-ivory"
                    : "mr-4 rounded-xl border border-jade/30 bg-obsidian/75 p-2.5 text-ivory"
                }
                data-testid={m.role === "assistant" ? "assistant-msg" : undefined}
              >
                <p className="whitespace-pre-wrap text-xs leading-relaxed">{m.text}</p>
                {m.cites && m.cites.length > 0 && (
                  <p className="mt-1.5 text-[11px] text-jade">
                    {es ? "Fuentes" : "Sources"}: {m.cites.map((c) => c.label).join(" · ")}
                  </p>
                )}
                {m.meta && <p className="mt-1 font-mono text-[10px] text-muted">{m.meta}</p>}
              </div>
            ))}
            {busy && (
              <p className="text-xs text-jade">
                {es
                  ? "Analizando con modelo local…"
                  : "Thinking with local model…"}
              </p>
            )}
            <div ref={end} />
          </div>

          <form
            className="flex gap-2 border-t border-gold/15 bg-deep/80 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={!analysisId || busy}
              maxLength={500}
              className="field text-xs"
              placeholder={es ? "Pregunta sobre este documento…" : "Ask about this document…"}
              aria-label={es ? "Mensaje" : "Message"}
              data-testid="chat-input"
            />
            <button
              type="submit"
              className="btn-gold px-3"
              disabled={!analysisId || busy}
              aria-label={es ? "Enviar" : "Send"}
              data-testid="chat-send"
            >
              <Send size={15} />
            </button>
          </form>
          <p className="bg-obsidian/80 px-4 py-1.5 text-[10px] text-muted">
            {es
              ? "No es asesoría jurídica. El chat solo usa el modelo local; el documento no sale de tu equipo."
              : "Not legal advice. Chat uses the local model only; the document stays on your machine."}
          </p>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={es ? "Abrir asistente IXBAL" : "Open IXBAL assistant"}
          className="btn-gold flex items-center gap-2 rounded-full px-4 py-2.5 text-sm shadow-xl"
          data-testid="assistant-open"
        >
          <MessageCircle size={17} aria-hidden />
          <span className="font-display tracking-wider">IXBAL</span>
        </button>
      )}
    </div>
  );
}

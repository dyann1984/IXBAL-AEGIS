"use client";

import { useState } from "react";
import { MessageCircle, Minus, X } from "lucide-react";

/**
 * MISSION 001 shell only: window, identity and honest status. No model is connected yet
 * (conversational engine lands in MISSION 004), so the input is disabled by design.
 */
export function FloatingAssistant({ lang }: { lang: "es" | "en" }) {
  const [open, setOpen] = useState(false);
  const es = lang === "es";
  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <section
          aria-label="IXBAL"
          className="panel w-[min(92vw,360px)] overflow-hidden"
        >
          <header className="flex items-center justify-between border-b border-gold/20 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-gold/60 bg-petrol text-gold-lum font-display">
                IX
              </span>
              <div>
                <p className="text-sm font-semibold">IXBAL</p>
                <p className="text-xs text-silver/70">{es ? "Asistente jurídico (no es abogada)" : "Legal assistant (not a lawyer)"}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <button aria-label={es ? "Minimizar" : "Minimize"} onClick={() => setOpen(false)} className="p-1 text-silver hover:text-warm"><Minus size={16} /></button>
              <button aria-label={es ? "Cerrar" : "Close"} onClick={() => setOpen(false)} className="p-1 text-silver hover:text-warm"><X size={16} /></button>
            </div>
          </header>
          <div className="space-y-3 p-4 text-sm text-silver">
            <p>
              {es
                ? "El motor conversacional aún no está conectado (MISSION 004). Esta ventana es solo la estructura de la interfaz."
                : "The conversational engine is not connected yet (MISSION 004). This window is only the interface structure."}
            </p>
            <input
              disabled
              className="field opacity-60"
              placeholder={es ? "Disponible próximamente" : "Coming soon"}
              aria-label={es ? "Mensaje" : "Message"}
            />
          </div>
        </section>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label={es ? "Abrir asistente IXBAL" : "Open IXBAL assistant"}
          className="btn-gold flex items-center gap-2 rounded-full shadow-lg"
        >
          <MessageCircle size={18} /> IXBAL
        </button>
      )}
    </div>
  );
}

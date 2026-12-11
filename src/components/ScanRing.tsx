export type Step = { id: string; label: string; state: "idle" | "running" | "done" | "skipped" | "error"; note?: string };

/** Circular scanner (gold + turquoise). Every ring state is driven by REAL pipeline events passed in `steps`; nothing animates when idle. */
export function ScanRing({ steps, busy, pct }: { steps: Step[]; busy: boolean; pct: number }) {
  const done = steps.filter((s) => s.state === "done" || s.state === "skipped").length;
  const R = 70, C = 2 * Math.PI * R;
  const frac = busy && pct > 0 ? pct / 100 : done / steps.length;
  return (
    <aside className="panel p-4" aria-label="Escáner AEGIS" data-testid="scan-ring">
      <div className="relative mx-auto h-44 w-44">
        <svg viewBox="0 0 180 180" className="h-full w-full" role="img" aria-label={`Progreso del escaneo: ${Math.round(frac * 100)} %`}>
          <defs>
            <linearGradient id="g1" x1="0" x2="1"><stop offset="0" stopColor="#f2d675" /><stop offset="1" stopColor="#b8892b" /></linearGradient>
            <linearGradient id="g2" x1="0" x2="1"><stop offset="0" stopColor="#00D9D0" /><stop offset="1" stopColor="#0a8f8a" /></linearGradient>
          </defs>
          <circle cx="90" cy="90" r={R} fill="rgba(0,20,18,.6)" stroke="rgba(212,175,55,.25)" strokeWidth="6" />
          <circle cx="90" cy="90" r={R} fill="none" stroke="url(#g1)" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} transform="rotate(-90 90 90)" />
          <circle cx="90" cy="90" r={R - 14} fill="none" stroke="rgba(0,217,208,.25)" strokeWidth="2" strokeDasharray="4 6" />
          {busy && (
            <g className="origin-center animate-spin [animation-duration:2.4s]" style={{ transformOrigin: "90px 90px" }}>
              <circle cx="90" cy="90" r={R - 14} fill="none" stroke="url(#g2)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${C * 0.2} ${C}`} />
            </g>
          )}
          <path d="M90 52 L116 62 V90 C116 108 104 120 90 127 C76 120 64 108 64 90 V62 Z" fill="rgba(212,175,55,.12)" stroke="#D4AF37" strokeWidth="2" />
          <path d="M90 66 V112 M76 76 H104 M78 76 L72 92 H84 Z M102 76 L96 92 H108 Z" stroke="#00D9D0" strokeWidth="1.6" fill="none" />
        </svg>
      </div>
      <p className="mt-1 text-center text-xs text-silver">{busy ? "Procesando…" : done === steps.length ? "Análisis completo" : "Listo para escanear"}</p>
      <ol className="mt-3 space-y-1.5 text-xs" aria-label="Etapas reales">
        {steps.map((s) => (
          <li key={s.id} className="flex gap-2" data-state={s.state} data-testid="scan-step">
            <span aria-hidden className={`mt-1 h-2 w-2 shrink-0 rounded-full ${s.state === "done" ? "bg-turquoise" : s.state === "running" ? "animate-pulse bg-gold" : s.state === "error" ? "bg-risk" : s.state === "skipped" ? "bg-silver/50" : "bg-white/15"}`} />
            <span><span className={s.state === "idle" ? "text-silver/60" : "text-silver"}>{s.label}</span>{s.note && <span className="block text-silver/60">{s.note}</span>}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] text-silver/60">Corrección, aprobación humana y exportación se realizan en el panel de resultados.</p>
    </aside>
  );
}

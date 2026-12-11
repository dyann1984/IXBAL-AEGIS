/** Central AEGIS shield with turquoise scan rings. Rings rotate ONLY while a real check runs (`busy`); idle state is static. */
export function AegisShield({ busy, state, className }: { busy: boolean; state: "idle" | "ok" | "warn"; className?: string }) {
  const tone = state === "ok" ? "#35C88A" : state === "warn" ? "#E85D65" : "#00D9D0";
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = (i * 6 * Math.PI) / 180; const l = i % 5 === 0 ? 10 : 5; const f = (v: number) => v.toFixed(2); return `M${f(200 + Math.cos(a) * 176)} ${f(200 + Math.sin(a) * 176)} L${f(200 + Math.cos(a) * (176 + l))} ${f(200 + Math.sin(a) * (176 + l))}`; }).join(" ");
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={state === "ok" ? "Escudo AEGIS: comprobaciones superadas" : state === "warn" ? "Escudo AEGIS: hay componentes sin disponibilidad" : "Escudo AEGIS en reposo"} data-testid="aegis-shield">
      <defs>
        <radialGradient id="sh-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor={tone} stopOpacity=".4" /><stop offset="1" stopColor={tone} stopOpacity="0" /></radialGradient>
        <linearGradient id="sh-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D477" /><stop offset=".5" stopColor="#B8892B" /><stop offset="1" stopColor="#F5D477" /></linearGradient>
        <linearGradient id="sh-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d3b3d" /><stop offset="1" stopColor="#031013" /></linearGradient>
        <linearGradient id="sh-sil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#8d959b" /></linearGradient>
      </defs>
      <circle cx="200" cy="200" r="198" fill="url(#sh-glow)" />
      <circle cx="200" cy="200" r="186" fill="none" stroke="url(#sh-gold)" strokeWidth="2" opacity=".8" />
      <g className={busy ? "ring-spin" : ""}><path d={ticks} stroke={tone} strokeWidth="1.5" opacity=".75" /></g>
      <g className={busy ? "ring-spin-r" : ""}><circle cx="200" cy="200" r="158" fill="none" stroke={tone} strokeWidth="2.5" strokeDasharray="60 22 6 22" opacity=".8" /></g>
      <circle cx="200" cy="200" r="140" fill="none" stroke="url(#sh-gold)" strokeWidth="1" strokeDasharray="2 6" opacity=".8" />
      <path d="M200 76 L292 108 V206 C292 262 252 304 200 328 C148 304 108 262 108 206 V108 Z" fill="url(#sh-body)" stroke="url(#sh-gold)" strokeWidth="5" />
      <path d="M200 92 L276 118 V204 C276 252 243 288 200 308 C157 288 124 252 124 204 V118 Z" fill="none" stroke={tone} strokeOpacity=".5" strokeWidth="1.5" />
      <path d="M200 120 V262" stroke="url(#sh-sil)" strokeWidth="6" strokeLinecap="round" />
      <path d="M150 150 H250" stroke="url(#sh-sil)" strokeWidth="6" strokeLinecap="round" />
      <path d="M156 152 L132 206 H180 Z M244 152 L220 206 H268 Z" fill="none" stroke="url(#sh-gold)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M132 206 Q156 226 180 206 M220 206 Q244 226 268 206" fill="none" stroke="url(#sh-gold)" strokeWidth="4" />
      <path d="M172 266 H228" stroke="url(#sh-sil)" strokeWidth="6" strokeLinecap="round" />
      <circle cx="200" cy="120" r="7" fill={tone} />
    </svg>
  );
}
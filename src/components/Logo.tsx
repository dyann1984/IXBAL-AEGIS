import { useId } from "react";

type Variant = "horizontal" | "compact" | "isotype" | "mono";

/** The "A" of AEGIS: a stylised capital A whose crossbar is a balance beam with two pans; turquoise flare at the apex. */
function ScaleA({ stroke, glow, strokeWidth = 5 }: { stroke: string; glow?: string; strokeWidth?: number }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 52 L26 4 L48 52" />
      <path d="M26 4 V10" strokeWidth={strokeWidth * 0.6} />
      <path d="M11 33 H41" strokeWidth={strokeWidth * 0.55} />
      <path d="M8 35 L5 44 H17 L14 35 M38 35 L35 44 H47 L44 35" strokeWidth={strokeWidth * 0.34} />
      {glow ? (
        <g stroke="none">
          <circle cx="26" cy="4" r="9" fill={glow} opacity=".28" />
          <path d="M26 -9 L28 3 L40 4 L28 5 L26 17 L24 5 L12 4 L24 3 Z" fill={glow} />
          <circle cx="26" cy="4" r="2.2" fill="#ffffff" />
        </g>
      ) : null}
    </g>
  );
}

export function Logo({ variant = "horizontal", className, title = "IXBAL AEGIS" }: { variant?: Variant; className?: string; title?: string }) {
  const id = useId().replace(/:/g, "");
  const mono = variant === "mono";
  const silver = mono ? "currentColor" : `url(#s${id})`;
  const gold = mono ? "currentColor" : `url(#g${id})`;
  const glow = mono ? undefined : "#00D9D0";

  const defs = (
    <defs>
      <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" /><stop offset=".35" stopColor="#e6eaee" /><stop offset=".52" stopColor="#8d959b" /><stop offset=".62" stopColor="#d9dee2" /><stop offset="1" stopColor="#7b848a" />
      </linearGradient>
      <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff3b0" /><stop offset=".3" stopColor="#F5D477" /><stop offset=".55" stopColor="#B8892B" /><stop offset=".7" stopColor="#E6C15A" /><stop offset="1" stopColor="#8a6a18" />
      </linearGradient>
      <radialGradient id={`t${id}`}><stop offset="0" stopColor="#00D9D0" stopOpacity=".7" /><stop offset="1" stopColor="#00D9D0" stopOpacity="0" /></radialGradient>
      <filter id={`b${id}`} x="-10%" y="-10%" width="120%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="1.2" floodColor="#000" floodOpacity=".7" />
      </filter>
    </defs>
  );

  if (variant === "isotype") {
    return (
      <svg viewBox="-4 -14 60 78" className={className} role="img" aria-label={title}>
        {defs}
        <ScaleA stroke={gold} glow={glow} />
      </svg>
    );
  }

  // Horizontal lockup: IXBAL (metallic silver) + [A with scales] EGIS (metallic gold), turquoise flare on the A apex.
  const font = "var(--font-display), 'Cinzel', Georgia, serif";
  const compact = variant === "compact";
  return (
    <svg viewBox="0 0 560 100" className={className} role="img" aria-label={title} data-compact={compact ? "1" : undefined}>
      {defs}
      {!mono && <ellipse cx="392" cy="36" rx="120" ry="30" fill={`url(#t${id})`} opacity=".4" />}
      <g filter={mono ? undefined : `url(#b${id})`}>
        <text x="8" y="72" fontFamily={font} fontWeight="700" fontSize="68" letterSpacing="9" fill={silver} stroke={mono ? undefined : "#5c656b"} strokeWidth=".6">IXBAL</text>
        <g transform="translate(300 18) scale(1.1)"><ScaleA stroke={gold} glow={glow} /></g>
        <text x="362" y="72" fontFamily={font} fontWeight="700" fontSize="68" letterSpacing="9" fill={gold} stroke={mono ? undefined : "#6a4d0e"} strokeWidth=".6">EGIS</text>
      </g>
      <path d="M8 90 H552" stroke={mono ? "currentColor" : "#D4AF37"} strokeWidth="1.6" opacity=".85" />
      <path d="M280 90 l6 -5 l6 5 l-6 5 z" fill={mono ? "currentColor" : "#00D9D0"} />
    </svg>
  );
}

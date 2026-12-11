import { useId } from "react";

type Variant = "horizontal" | "compact" | "isotype" | "mono";

/** Balance of justice, used as the initial "A" of AEGIS and as the isotype. */
function Scale({ stroke, glow }: { stroke: string; glow?: string }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 4 L6 38 M20 4 L34 38" />
      <path d="M12.5 24 H27.5" />
      <path d="M20 4 V9" />
      <path d="M3 29 H15 L9 36 Z M25 29 H37 L31 36 Z" strokeWidth="1.6" />
      {glow ? <circle cx="20" cy="15" r="2" fill={glow} stroke="none" /> : null}
    </g>
  );
}

export function Logo({
  variant = "horizontal",
  className,
  title = "IXBAL AEGIS",
}: {
  variant?: Variant;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const mono = variant === "mono";
  const silver = mono ? "currentColor" : `url(#s${id})`;
  const gold = mono ? "currentColor" : `url(#g${id})`;
  const glow = mono ? undefined : "#00D9D0";

  const defs = (
    <defs>
      <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".55" stopColor="#D8DDE1" />
        <stop offset="1" stopColor="#8D959B" />
      </linearGradient>
      <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F5D477" />
        <stop offset=".6" stopColor="#D4AF37" />
        <stop offset="1" stopColor="#9C7D1F" />
      </linearGradient>
      <radialGradient id={`t${id}`}>
        <stop offset="0" stopColor="#00D9D0" stopOpacity=".9" />
        <stop offset="1" stopColor="#00D9D0" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  if (variant === "isotype") {
    return (
      <svg viewBox="0 0 40 42" className={className} role="img" aria-label={title}>
        {defs}
        <Scale stroke={gold} glow={glow} />
      </svg>
    );
  }

  const compact = variant === "compact";
  const w = compact ? 210 : 360;
  return (
    <svg viewBox={`0 0 ${w} 70`} className={className} role="img" aria-label={title}>
      {defs}
      {!mono && <ellipse cx={w / 2} cy="30" rx={w / 3} ry="14" fill={`url(#t${id})`} opacity=".35" />}
      <text
        x={w / 2}
        y="30"
        textAnchor="middle"
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 26 : 34}
        letterSpacing="6"
        fill={silver}
      >
        IXBAL
      </text>
      {/* AEGIS: the A is the scale glyph, rest is text */}
      <g transform={`translate(${w / 2 - (compact ? 62 : 82)} 36) scale(${compact ? 0.62 : 0.78})`}>
        <Scale stroke={gold} glow={glow} />
      </g>
      <text
        x={w / 2 - (compact ? 34 : 50)}
        y={compact ? 64 : 65}
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 22 : 30}
        letterSpacing="5"
        fill={gold}
      >
        EGIS
      </text>
      <path
        d={`M${w * 0.12} 69 H${w * 0.88}`}
        stroke={mono ? "currentColor" : "#D4AF37"}
        strokeWidth="1.5"
        opacity=".8"
      />
    </svg>
  );
}

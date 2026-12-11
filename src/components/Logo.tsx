import { useId } from "react";

type Variant = "horizontal" | "compact" | "isotype" | "mono";

/**
 * Balance of justice integrated as the architectural "A" of AEGIS and as standalone isotype.
 * Crafted in antique gold (#C6A15B) with a jade (#35C6A0) fulcrum jewel.
 */
function Scale({ stroke, glow }: { stroke: string; glow?: string }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      {/* Pyramid-inspired A-frame */}
      <path d="M20 4 L6 38 M20 4 L34 38" />
      {/* Balance beam */}
      <path d="M10.5 23.5 H29.5" />
      {/* Crown pillar */}
      <path d="M20 4 V10" />
      {/* Suspended justice pans */}
      <path d="M4 29 H15 L9.5 36 Z M25 29 H36 L30.5 36 Z" strokeWidth="1.5" />
      {/* Jade fulcrum */}
      {glow ? (
        <>
          <circle cx="20" cy="15.5" r="3.4" fill={glow} fillOpacity="0.22" stroke="none" />
          <circle cx="20" cy="15.5" r="2" fill={glow} stroke="none" />
        </>
      ) : null}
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
  const ivory = mono ? "currentColor" : `url(#i${id})`;
  const gold = mono ? "currentColor" : `url(#g${id})`;
  const glow = mono ? undefined : "#35C6A0";

  const defs = (
    <defs>
      <linearGradient id={`i${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".55" stopColor="#F5F1E8" />
        <stop offset="1" stopColor="#B8B2A6" />
      </linearGradient>
      <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E5C98B" />
        <stop offset=".55" stopColor="#C6A15B" />
        <stop offset="1" stopColor="#8C6F38" />
      </linearGradient>
      <radialGradient id={`t${id}`}>
        <stop offset="0" stopColor="#35C6A0" stopOpacity=".8" />
        <stop offset="1" stopColor="#35C6A0" stopOpacity="0" />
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
  const w = compact ? 220 : 370;
  return (
    <svg viewBox={`0 0 ${w} 74`} className={className} role="img" aria-label={title}>
      {defs}
      {!mono && <ellipse cx={w / 2} cy="30" rx={w / 3} ry="15" fill={`url(#t${id})`} opacity=".28" />}
      <text
        x={w / 2}
        y="30"
        textAnchor="middle"
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 25 : 34}
        letterSpacing="6.5"
        fill={ivory}
      >
        IXBAL
      </text>
      {/* AEGIS: the A is the scale of justice */}
      <g transform={`translate(${w / 2 - (compact ? 64 : 84)} 37) scale(${compact ? 0.62 : 0.78})`}>
        <Scale stroke={gold} glow={glow} />
      </g>
      <text
        x={w / 2 - (compact ? 35 : 51)}
        y={compact ? 65 : 67}
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 22 : 30}
        letterSpacing="5.5"
        fill={gold}
      >
        EGIS
      </text>
      <path
        d={`M${w * 0.14} 72 H${w * 0.86}`}
        stroke={mono ? "currentColor" : "#C6A15B"}
        strokeWidth="1.2"
        opacity=".65"
      />
    </svg>
  );
}

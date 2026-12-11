import { useId } from "react";

type Variant = "horizontal" | "compact" | "isotype" | "mono";

/**
 * Official IXBAL AEGIS Balance of Justice integrated as the monumental "A" of AEGIS,
 * with a 4-point jade star glowing inside the arch and suspended golden pans.
 */
function BalanceA({
  gold,
  jade,
  mono,
}: {
  gold: string;
  jade?: string;
  mono?: boolean;
}) {
  return (
    <g>
      {/* Balance crown & crossbar above the A apex */}
      <g fill="none" stroke={gold} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 3 V11" />
        <path d="M9 12 Q24 9.5 39 12" strokeWidth="2.2" />
        {/* Left & Right scale chains + pans */}
        <path d="M10 12.5 L5.5 23.5 M10 12.5 L14.5 23.5" strokeWidth="1.15" />
        <path d="M38 12.5 L33.5 23.5 M38 12.5 L42.5 23.5" strokeWidth="1.15" />
        <path d="M4.5 23.5 Q10 27.5 15.5 23.5 Z" fill={gold} strokeWidth="1.1" />
        <path d="M32.5 23.5 Q38 27.5 43.5 23.5 Z" fill={gold} strokeWidth="1.1" />
        {/* Finial jewel */}
        <polygon points="24,1.5 26.2,4.5 24,7.5 21.8,4.5" fill={gold} stroke="none" />
      </g>

      {/* Monumental "A" legs forming the scale pillar */}
      <path
        d="M24 11.5 L8.5 46 H14 L24 21.5 L34 46 H39.5 Z"
        fill={gold}
      />

      {/* 4-point Jade star inside the A arch */}
      {!mono && jade && (
        <g>
          <circle cx="24" cy="34.5" r="7" fill={jade} fillOpacity="0.22" />
          <path
            d="M24 27.5 L25.8 32.7 L31 34.5 L25.8 36.3 L24 41.5 L22.2 36.3 L17 34.5 L22.2 32.7 Z"
            fill={jade}
          />
          <circle cx="24" cy="34.5" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      )}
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
  const silver = mono ? "currentColor" : `url(#sil-${id})`;
  const gold = mono ? "currentColor" : `url(#gld-${id})`;
  const jade = mono ? undefined : "#35C6A0";

  const defs = (
    <defs>
      <linearGradient id={`sil-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset=".45" stopColor="#E4E7EB" />
        <stop offset="1" stopColor="#8D959B" />
      </linearGradient>
      <linearGradient id={`gld-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFF2C6" />
        <stop offset=".38" stopColor="#E5C98B" />
        <stop offset=".72" stopColor="#C6A15B" />
        <stop offset="1" stopColor="#8C6F38" />
      </linearGradient>
      <radialGradient id={`jd-${id}`}>
        <stop offset="0" stopColor="#35C6A0" stopOpacity=".85" />
        <stop offset="1" stopColor="#35C6A0" stopOpacity="0" />
      </radialGradient>
    </defs>
  );

  if (variant === "isotype") {
    return (
      <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
        {defs}
        <BalanceA gold={gold} jade={jade} mono={mono} />
      </svg>
    );
  }

  const compact = variant === "compact";
  return (
    <svg viewBox="0 0 420 74" className={className} role="img" aria-label={title}>
      {defs}
      {/* Ambient jade spark */}
      {!mono && <ellipse cx="228" cy="44" rx="85" ry="18" fill={`url(#jd-${id})`} opacity=".22" />}

      {/* IXBAL in metallic silver */}
      <text
        x="190"
        y="49"
        textAnchor="end"
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 34 : 36}
        letterSpacing="4.5"
        fill={silver}
      >
        IXBAL
      </text>

      {/* Monumental Balance-of-Justice A */}
      <g transform="translate(196 4) scale(0.98)">
        <BalanceA gold={gold} jade={jade} mono={mono} />
      </g>

      {/* EGIS in metallic antique gold */}
      <text
        x="244"
        y="49"
        textAnchor="start"
        fontFamily="var(--font-display), Georgia, serif"
        fontWeight="700"
        fontSize={compact ? 34 : 36}
        letterSpacing="4.5"
        fill={gold}
      >
        EGIS
      </text>

      {/* Sleek curved golden horizon arc + turquoise center spark */}
      <path
        d="M28 60 Q210 51 392 60"
        fill="none"
        stroke={gold}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity=".9"
      />
      {!mono && (
        <path
          d="M210 54 L212 58.5 L217 60 L212 61.5 L210 66 L208 61.5 L203 60 L208 58.5 Z"
          fill="#35C6A0"
        />
      )}
    </svg>
  );
}

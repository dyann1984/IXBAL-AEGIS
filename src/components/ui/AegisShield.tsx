import { useId } from "react";

/**
 * Central Document Shield with glowing turquoise/jade technological rings,
 * matching the official IXBAL AEGIS Royal Dashboard centerpiece.
 */
export function AegisShield({ className = "h-44 w-44" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`sh-glow-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#35C6A0" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#35C6A0" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#080B10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`sh-gold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF2C6" />
          <stop offset="50%" stopColor="#C6A15B" />
          <stop offset="100%" stopColor="#8C6F38" />
        </linearGradient>
      </defs>

      {/* Ambient jade energy field */}
      <circle cx="110" cy="110" r="102" fill={`url(#sh-glow-${uid})`} />

      {/* Concentric technological rings */}
      <circle cx="110" cy="110" r="92" fill="none" stroke="#35C6A0" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="110" cy="110" r="82" fill="none" stroke="#35C6A0" strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="18 8 4 8" />
      <circle cx="110" cy="110" r="70" fill="none" stroke="#C6A15B" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="3 6" />
      <circle cx="110" cy="110" r="58" fill="#080B10" fillOpacity="0.72" stroke="#35C6A0" strokeOpacity="0.55" strokeWidth="1.5" />

      {/* Legal document silhouette in antique gold */}
      <g fill="none" stroke={`url(#sh-gold-${uid})`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M84 74 H116 L130 88 V142 H84 Z" fill="#10141C" fillOpacity="0.9" />
        <path d="M116 74 V88 H130" />
        <path d="M93 102 H120" strokeOpacity="0.85" />
        <path d="M93 114 H120" strokeOpacity="0.75" />
        <path d="M93 126 H109" strokeOpacity="0.65" />
      </g>

      {/* Verification seal badge */}
      <circle cx="129" cy="134" r="16" fill="#080B10" stroke={`url(#sh-gold-${uid})`} strokeWidth="2.2" />
      <path d="M122.5 134 L127 138.5 L136 129.5" fill="none" stroke="#35C6A0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

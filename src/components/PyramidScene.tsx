/**
 * Original vector scene: stepped Mesoamerican pyramid, jungle silhouettes and a golden ornamental ring.
 * Pure SVG (no embedded text, no copied reference imagery).
 */
export function PyramidScene({ className }: { className?: string }) {
  const steps = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 800 900"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#031013" />
          <stop offset=".55" stopColor="#0A292C" />
          <stop offset="1" stopColor="#061D20" />
        </linearGradient>
        <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f4a47" />
          <stop offset="1" stopColor="#0d2326" />
        </linearGradient>
        <radialGradient id="halo" cx=".5" cy=".4" r=".5">
          <stop offset="0" stopColor="#F5D477" stopOpacity=".55" />
          <stop offset=".5" stopColor="#00D9D0" stopOpacity=".12" />
          <stop offset="1" stopColor="#00D9D0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="900" fill="url(#sky)" />
      <circle cx="400" cy="330" r="360" fill="url(#halo)" />
      {/* ornamental ring */}
      <g fill="none" stroke="#D4AF37" opacity=".75">
        <circle cx="400" cy="330" r="230" strokeWidth="1.5" />
        <circle cx="400" cy="330" r="216" strokeWidth=".8" strokeDasharray="3 7" />
        <circle cx="400" cy="330" r="244" strokeWidth=".6" strokeDasharray="14 10" />
      </g>
      {/* pyramid steps */}
      <g>
        {steps.map((i) => {
          const w = 620 - i * 62;
          const y = 760 - i * 52;
          return (
            <g key={i}>
              <rect x={400 - w / 2} y={y} width={w} height="54" fill="url(#stone)" stroke="#D4AF37" strokeOpacity=".28" />
              <rect x={400 - w / 2 + 8} y={y + 20} width={w - 16} height="3" fill="#D4AF37" opacity=".18" />
            </g>
          );
        })}
        {/* temple on top */}
        <rect x="360" y="262" width="80" height="48" fill="#1b3532" stroke="#D4AF37" strokeOpacity=".5" />
        <rect x="388" y="276" width="24" height="34" fill="#031013" />
        <rect x="350" y="254" width="100" height="10" fill="#2f4a47" stroke="#D4AF37" strokeOpacity=".5" />
        {/* central stairway */}
        <path d="M376 760 L388 302 H412 L424 760 Z" fill="#0d2326" stroke="#00D9D0" strokeOpacity=".35" />
      </g>
      {/* jungle */}
      <g fill="#031013">
        <path d="M0 900 V700 Q60 620 120 690 Q170 560 240 700 Q280 640 320 760 V900 Z" />
        <path d="M800 900 V680 Q740 590 680 670 Q630 540 560 700 Q520 650 480 770 V900 Z" />
      </g>
      <g fill="#0A292C" opacity=".8">
        <path d="M0 900 V790 Q80 740 150 800 Q210 740 280 820 V900 Z" />
        <path d="M800 900 V800 Q720 750 650 810 Q590 750 520 830 V900 Z" />
      </g>
    </svg>
  );
}

/** Discreet stepped-fret corner ornament for internal screens. */
export function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none" stroke="#D4AF37" strokeOpacity=".35">
      <path d="M2 118 V2 H118" strokeWidth="1.5" />
      <path d="M14 106 V14 H106 V30 H30 V106 Z" strokeWidth="1" />
      <path d="M26 94 V26 H94 V38 H38 V94 Z" strokeWidth="1" />
    </svg>
  );
}

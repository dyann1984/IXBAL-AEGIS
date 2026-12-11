import { useId } from "react";

/**
 * Original cinematic vector scene: stepped Mesoamerican pyramids under obsidian night sky,
 * golden solar halo, stone reliefs, and mist silhouettes.
 */
export function PyramidScene({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const steps = Array.from({ length: 9 }, (_, i) => i);

  return (
    <svg
      viewBox="0 0 960 1000"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080B10" />
          <stop offset=".48" stopColor="#10141C" />
          <stop offset=".85" stopColor="#131923" />
          <stop offset="1" stopColor="#080B10" />
        </linearGradient>

        <radialGradient id={`sun-${uid}`} cx=".5" cy=".38" r=".48">
          <stop offset="0" stopColor="#E5C98B" stopOpacity=".42" />
          <stop offset=".35" stopColor="#C6A15B" stopOpacity=".18" />
          <stop offset=".68" stopColor="#35C6A0" stopOpacity=".06" />
          <stop offset="1" stopColor="#080B10" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={`stone-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#232B38" />
          <stop offset=".5" stopColor="#151B24" />
          <stop offset="1" stopColor="#0C1017" />
        </linearGradient>

        <linearGradient id={`stone-side-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#181F29" />
          <stop offset="1" stopColor="#090D12" />
        </linearGradient>

        <linearGradient id={`mist-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#080B10" stopOpacity="0" />
          <stop offset=".7" stopColor="#080B10" stopOpacity=".65" />
          <stop offset="1" stopColor="#080B10" stopOpacity=".98" />
        </linearGradient>
      </defs>

      {/* Deep obsidian sky */}
      <rect width="960" height="1000" fill={`url(#sky-${uid})`} />

      {/* Subtle celestial stars */}
      <g fill="#F5F1E8" opacity=".32">
        <circle cx="140" cy="120" r="1.1" />
        <circle cx="290" cy="85" r="0.9" />
        <circle cx="480" cy="60" r="1.2" />
        <circle cx="670" cy="110" r="1" />
        <circle cx="820" cy="150" r="1.2" />
        <circle cx="210" cy="210" r="0.8" />
        <circle cx="750" cy="220" r="0.9" />
      </g>

      {/* Golden atmospheric halo */}
      <circle cx="480" cy="370" r="420" fill={`url(#sun-${uid})`} />

      {/* Astronomical calendar rings */}
      <g fill="none" stroke="#C6A15B" opacity=".45">
        <circle cx="480" cy="370" r="260" strokeWidth="1.2" />
        <circle cx="480" cy="370" r="244" strokeWidth=".7" strokeDasharray="3 8" />
        <circle cx="480" cy="370" r="276" strokeWidth=".6" strokeDasharray="16 12" opacity=".6" />
        <circle cx="480" cy="370" r="196" stroke="#35C6A0" strokeWidth=".6" strokeDasharray="2 10" opacity=".4" />
      </g>

      {/* Distant secondary pyramid (left) */}
      <g opacity=".55">
        {[0, 1, 2, 3, 4].map((i) => {
          const w = 260 - i * 42;
          const y = 840 - i * 36;
          return (
            <rect
              key={`l-${i}`}
              x={150 - w / 2}
              y={y}
              width={w}
              height="38"
              fill={`url(#stone-side-${uid})`}
              stroke="#C6A15B"
              strokeOpacity=".16"
            />
          );
        })}
      </g>

      {/* Distant secondary pyramid (right) */}
      <g opacity=".5">
        {[0, 1, 2, 3, 4].map((i) => {
          const w = 240 - i * 40;
          const y = 850 - i * 34;
          return (
            <rect
              key={`r-${i}`}
              x={810 - w / 2}
              y={y}
              width={w}
              height="36"
              fill={`url(#stone-side-${uid})`}
              stroke="#C6A15B"
              strokeOpacity=".16"
            />
          );
        })}
      </g>

      {/* Main central stepped pyramid */}
      <g>
        {steps.map((i) => {
          const w = 680 - i * 64;
          const y = 835 - i * 54;
          return (
            <g key={i}>
              <rect
                x={480 - w / 2}
                y={y}
                width={w}
                height="56"
                fill={`url(#stone-${uid})`}
                stroke="#C6A15B"
                strokeOpacity={0.22 + i * 0.02}
                strokeWidth="1"
              />
              {/* Carved gold rim line */}
              <rect
                x={480 - w / 2 + 10}
                y={y + 18}
                width={w - 20}
                height="2"
                fill="#C6A15B"
                opacity=".14"
              />
            </g>
          );
        })}

        {/* Upper sanctuary temple */}
        <rect x="434" y="316" width="92" height="52" fill="#18202B" stroke="#C6A15B" strokeOpacity=".5" />
        <rect x="466" y="330" width="28" height="38" fill="#080B10" stroke="#35C6A0" strokeOpacity=".45" strokeWidth="1" />
        <rect x="422" y="306" width="116" height="12" fill="#232B38" stroke="#C6A15B" strokeOpacity=".55" />

        {/* Central monumental stairway */}
        <path
          d="M452 835 L466 368 H494 L508 835 Z"
          fill="#10141C"
          stroke="#C6A15B"
          strokeOpacity=".38"
        />
        <path
          d="M480 368 V835"
          stroke="#35C6A0"
          strokeOpacity=".22"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
      </g>

      {/* Foreground obsidian mist & jungle silhouettes */}
      <g fill="#080B10">
        <path d="M0 1000 V760 Q70 680 140 745 Q210 620 290 765 Q335 710 380 820 V1000 Z" />
        <path d="M960 1000 V750 Q890 660 820 735 Q750 610 670 765 Q625 715 580 825 V1000 Z" />
      </g>
      <rect y="740" width="960" height="260" fill={`url(#mist-${uid})`} />
    </svg>
  );
}

/** Discreet stepped-fret (greca) corner ornament for internal screens. */
export function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none" stroke="#C6A15B" strokeOpacity=".26">
      <path d="M2 118 V2 H118" strokeWidth="1.4" />
      <path d="M14 106 V14 H106 V30 H30 V106 Z" strokeWidth="1" />
      <path d="M26 94 V26 H94 V38 H38 V94 Z" strokeWidth=".9" />
    </svg>
  );
}

/**
 * Cinematic Mesoamerican scene, built as ORIGINAL vector art with real lighting: a stepped pyramid whose stone is textured
 * (SVG turbulence + diffuse lighting from a turquoise light), carved fret/greca relief bands, layered jungle (procedural fronds),
 * volumetric light shafts, mist, fireflies and a gold ancestral ring. No reference collage is embedded or traced.
 * (Photographic assets are not available in the repository; see docs/VISUAL_STATUS.md.)
 */
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

function Fronds({ x, y, n, len, seed, fill, flip = 1 }: { x: number; y: number; n: number; len: number; seed: number; fill: string; flip?: number }) {
  const r = rnd(seed);
  return (
    <g fill={fill}>
      {Array.from({ length: n }, (_, i) => {
        const a = (-100 + (i / (n - 1)) * 200) * (Math.PI / 180) * 0.9 - Math.PI / 2;
        const l = len * (0.6 + r() * 0.5);
        const ex = x + Math.cos(a) * l * flip, ey = y + Math.sin(a) * l * 0.8 + l * 0.35;
        const cx = x + Math.cos(a) * l * 0.55 * flip, cy = y + Math.sin(a) * l * 0.9 - l * 0.15;
        return <path key={i} d={`M${x} ${y} Q${cx} ${cy - 10} ${ex} ${ey} Q${cx} ${cy + 14} ${x} ${y + 6} Z`} />;
      })}
    </g>
  );
}

export function PyramidScene({ className, variant = "full" }: { className?: string; variant?: "full" | "subtle" }) {
  const steps = Array.from({ length: 9 }, (_, i) => i);
  const r = rnd(7);
  const leaves = Array.from({ length: 14 }, (_, i) => ({ x: i < 7 ? 20 + r() * 260 : 520 + r() * 260, y: 560 + r() * 330, n: 9, len: 90 + r() * 140, seed: 11 + i * 13 }));
  const flies = Array.from({ length: 26 }, () => ({ x: r() * 800, y: 300 + r() * 520, s: 0.8 + r() * 1.6 }));
  return (
    <svg viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#010a0c" /><stop offset=".5" stopColor="#07262a" /><stop offset="1" stopColor="#031417" /></linearGradient>
        <radialGradient id="halo" cx=".5" cy=".36" r=".55"><stop offset="0" stopColor="#F5D477" stopOpacity=".5" /><stop offset=".35" stopColor="#00D9D0" stopOpacity=".18" /><stop offset="1" stopColor="#00D9D0" stopOpacity="0" /></radialGradient>
        <linearGradient id="goldedge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D477" /><stop offset=".5" stopColor="#B8892B" /><stop offset="1" stopColor="#F5D477" /></linearGradient>
        <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00D9D0" stopOpacity=".28" /><stop offset="1" stopColor="#00D9D0" stopOpacity="0" /></linearGradient>
        <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5fe6dd" stopOpacity="0" /><stop offset="1" stopColor="#5fe6dd" stopOpacity=".18" /></linearGradient>
        <filter id="stone" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".035 .09" numOctaves="4" seed="3" result="n" />
          <feDiffuseLighting in="n" surfaceScale="3.2" diffuseConstant="1.15" lightingColor="#9fe9e2" result="l"><feDistantLight azimuth="235" elevation="38" /></feDiffuseLighting>
          <feColorMatrix in="l" type="matrix" values=".35 0 0 0 0  0 .52 0 0 0.02  0 0 .5 0 0.02  0 0 0 1 0" />
        </filter>
        <filter id="soft"><feGaussianBlur stdDeviation="2.2" /></filter>
        <filter id="blur6"><feGaussianBlur stdDeviation="9" /></filter>
        <clipPath id="pyr"><path d="M400 250 L620 790 H180 Z" /></clipPath>
      </defs>
      <rect width="800" height="900" fill="url(#sky)" />
      <circle cx="400" cy="300" r="380" fill="url(#halo)" />
      {/* distant ridge */}
      <path d="M0 640 Q120 560 230 620 T450 600 T650 610 T800 590 V900 H0 Z" fill="#052225" opacity=".9" />
      {/* light shafts */}
      <g filter="url(#blur6)" opacity={variant === "subtle" ? ".5" : "1"}>
        <path d="M330 0 L470 0 L610 800 L190 800 Z" fill="url(#shaft)" opacity=".5" />
        <path d="M260 0 L300 0 L360 700 L230 700 Z" fill="url(#shaft)" opacity=".35" />
      </g>
      {/* ancestral ring */}
      <g fill="none" stroke="url(#goldedge)">
        <circle cx="400" cy="300" r="240" strokeWidth="2.2" opacity=".85" />
        <circle cx="400" cy="300" r="224" strokeWidth=".9" strokeDasharray="2 7" opacity=".8" />
        <circle cx="400" cy="300" r="256" strokeWidth=".8" strokeDasharray="16 9" opacity=".6" />
        {Array.from({ length: 36 }, (_, i) => { const a = (i * 10 * Math.PI) / 180; return <path key={i} d={`M${400 + Math.cos(a) * 240} ${300 + Math.sin(a) * 240} L${400 + Math.cos(a) * 252} ${300 + Math.sin(a) * 252}`} strokeWidth="1.4" opacity=".7" />; })}
      </g>
      {/* pyramid: textured stone body */}
      <g>
        <g clipPath="url(#pyr)"><rect x="150" y="240" width="500" height="560" filter="url(#stone)" /></g>
        {steps.map((i) => {
          const w = 470 - i * 46, y = 790 - (i + 1) * 54, half = w / 2;
          return (
            <g key={i}>
              <rect x={400 - half} y={y} width={w} height="54" fill={i % 2 ? "rgba(0,15,16,.28)" : "rgba(0,15,16,.12)"} stroke="#D4AF37" strokeOpacity=".5" />
              <rect x={400 - half} y={y} width={w} height="4" fill="#9fe9e2" opacity=".35" />
              {/* greca relief band */}
              <path d={Array.from({ length: Math.max(2, Math.floor(w / 26)) }, (_, k) => `M${400 - half + 8 + k * 26} ${y + 38} h10 v-12 h10 v-8`).join(" ")} fill="none" stroke="#D4AF37" strokeOpacity=".42" strokeWidth="1.6" />
            </g>
          );
        })}
        <path d="M382 790 L392 248 H408 L418 790 Z" fill="rgba(0,10,12,.55)" stroke="#00D9D0" strokeOpacity=".5" />
        {Array.from({ length: 16 }, (_, k) => <path key={k} d={`M${385 + (k % 2) * 0} ${790 - k * 34} H${415}`} stroke="#00D9D0" strokeOpacity=".25" />)}
        {/* temple + glowing doorway */}
        <rect x="360" y="218" width="80" height="40" fill="#0b2a2b" stroke="#D4AF37" strokeOpacity=".7" />
        <rect x="350" y="208" width="100" height="12" fill="#12393a" stroke="#D4AF37" strokeOpacity=".7" />
        <rect x="388" y="230" width="24" height="28" fill="#00D9D0" opacity=".7" filter="url(#soft)" />
        <rect x="392" y="234" width="16" height="24" fill="#c9fffb" opacity=".85" />
      </g>
      {/* mist */}
      <rect x="0" y="560" width="800" height="340" fill="url(#mist)" />
      {/* jungle layers */}
      <g opacity=".95">
        <Fronds x={0} y={900} n={13} len={330} seed={5} fill="#021113" />
        <Fronds x={800} y={900} n={13} len={340} seed={9} fill="#021113" flip={-1} />
        {leaves.map((l, i) => <Fronds key={i} x={l.x} y={l.y} n={l.n} len={l.len} seed={l.seed} fill={i % 3 === 0 ? "#04191b" : "#062a2d"} flip={i < 7 ? 1 : -1} />)}
        <Fronds x={90} y={880} n={11} len={260} seed={21} fill="#010b0c" />
        <Fronds x={720} y={880} n={11} len={270} seed={23} fill="#010b0c" flip={-1} />
      </g>
      {/* fireflies */}
      <g fill="#8ff5ee">{flies.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={f.s} opacity={0.35 + (i % 4) * 0.15} />)}</g>
    </svg>
  );
}

/** Discreet stepped-fret corner ornament for internal screens. */
export function CornerOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none" stroke="#D4AF37" strokeOpacity=".5">
      <path d="M2 118 V2 H118" strokeWidth="1.8" />
      <path d="M14 106 V14 H106 V30 H30 V106 Z" strokeWidth="1" />
      <path d="M26 94 V26 H94 V38 H38 V94 Z" strokeWidth="1" />
      <path d="M44 44 h14 v14 h-14 z M62 62 h14 v14 h-14 z" strokeWidth="1" />
    </svg>
  );
}

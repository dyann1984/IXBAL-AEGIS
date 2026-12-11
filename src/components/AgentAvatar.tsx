export type AgentKey = "ixbal" | "kin" | "balam" | "helios" | "chronos" | "ahtzib" | "xray" | "redteam" | "aegis";

export const AGENT_META: Record<AgentKey, { name: string; title: string; specialty: string; hue: string; hue2: string }> = {
  ixbal: { name: "IXBAL", title: "Orquestadora · guardiana jurídica", specialty: "Coordina a los agentes, consolida hallazgos y calcula el índice orientativo de riesgo.", hue: "#D4AF37", hue2: "#F5D477" },
  kin: { name: "KIN", title: "Investigador de fundamentos", specialty: "Identifica leyes y artículos citados; con HELIOS los contrasta con fuentes oficiales (modos local-privado e híbrido).", hue: "#F5D477", hue2: "#B8892B" },
  balam: { name: "BALAM", title: "Guardián jaguar", specialty: "Detecta indicadores de riesgo contractual y de posible fraude (no confirma fraude).", hue: "#E85D65", hue2: "#F2A65A" },
  helios: { name: "HELIOS", title: "Verificador de evidencias", specialty: "Recupera y verifica fuentes oficiales; distingue «no encontrado» de «no existe».", hue: "#F5D477", hue2: "#00D9D0" },
  chronos: { name: "CHRONOS", title: "Guardián del tiempo jurídico", specialty: "Fechas, plazos y contradicciones temporales; marca todo como provisional.", hue: "#35C88A", hue2: "#00D9D0" },
  ahtzib: { name: "AH TZ’IB", title: "Escriba jurídico", specialty: "Concordancia y ortografía mecánica sin alterar hechos ni cifras.", hue: "#D8DDE1", hue2: "#8D959B" },
  xray: { name: "X-RAY", title: "Detector de contradicciones", specialty: "Contradicciones internas, numeración, campos incompletos y referencias cruzadas.", hue: "#00D9D0", hue2: "#5fe6dd" },
  redteam: { name: "RED TEAM", title: "Auditor independiente", specialty: "Cuestiona los hallazgos: puede degradarlos, rechazarlos o marcar conflicto.", hue: "#E85D65", hue2: "#8D959B" },
  aegis: { name: "AEGIS", title: "Escudo de protección documental", specialty: "Trata el documento como dato no confiable y detecta instrucciones dirigidas a la IA.", hue: "#00D9D0", hue2: "#D4AF37" },
};

const GLYPH: Record<AgentKey, React.ReactNode> = {
  // IXBAL: Mesoamerican woman guardian — quetzal-feather headdress, jade ear ornaments, gold collar.
  ixbal: (<g>
    <g fill="#F5D477" stroke="#8a6a1c" strokeWidth=".6">{[-62, -42, -22, 0, 22, 42, 62].map((a) => <path key={a} d="M32 30 C27 18 28 8 32 3 C36 8 37 18 32 30Z" transform={`rotate(${a} 32 30)`} opacity={a === 0 ? 1 : 0.85} />)}</g>
    <g fill="#00D9D0" opacity=".9">{[-42, 0, 42].map((a) => <ellipse key={a} cx="32" cy="12" rx="1.6" ry="3.4" transform={`rotate(${a} 32 30)`} />)}</g>
    <path d="M17 30 C14 44 16 54 22 58 C20 48 21 38 23 30Z M47 30 C50 44 48 54 42 58 C44 48 43 38 41 30Z" fill="#05181a" stroke="#00D9D0" strokeOpacity=".4" strokeWidth=".6" />
    <path d="M32 18 C24 18 21 25 22 33 C23 42 27 47 32 47 C37 47 41 42 42 33 C43 25 40 18 32 18Z" fill="#c68a58" />
    <path d="M22 28 C24 20 40 20 42 28 C38 23 26 23 22 28Z" fill="#05181a" />
    <path d="M24.5 31 q3 -2.4 6 0 M33.5 31 q3 -2.4 6 0" stroke="#05181a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    <circle cx="27.5" cy="31.6" r="1.1" fill="#00D9D0" /><circle cx="36.5" cy="31.6" r="1.1" fill="#00D9D0" />
    <path d="M32 33 V38 M30.4 39 q1.6 1 3.2 0" stroke="#8a5a34" strokeWidth="1" fill="none" />
    <path d="M28.5 42.5 q3.5 2.2 7 0 q-3.5 -.8 -7 0Z" fill="#a6403f" />
    <ellipse cx="21.5" cy="38" rx="2" ry="3.6" fill="#35C88A" stroke="#F5D477" strokeWidth=".7" /><ellipse cx="42.5" cy="38" rx="2" ry="3.6" fill="#35C88A" stroke="#F5D477" strokeWidth=".7" />
    <path d="M18 54 Q32 66 46 54 L44 50 Q32 58 20 50Z" fill="#F5D477" stroke="#8a6a1c" strokeWidth=".6" />
    <g fill="#00D9D0"><circle cx="26" cy="55" r="1.3" /><circle cx="32" cy="58" r="1.5" /><circle cx="38" cy="55" r="1.3" /></g>
  </g>),  kin: (<g><circle cx="32" cy="32" r="9" fill="currentColor" /><path d="M32 8 V18 M32 46 V56 M8 32 H18 M46 32 H56 M15 15 L22 22 M42 42 L49 49 M49 15 L42 22 M22 42 L15 49" stroke="currentColor" strokeWidth="3" /><path d="M24 54 h16 M26 58 h12" stroke="currentColor" strokeWidth="1.6" opacity=".7" /></g>),
  // BALAM: jaguar guardian — ochre head, rosette spots, emerald eyes, fangs.
  balam: (<g>
    <path d="M10 24 L14 8 L26 17 Q32 15 38 17 L50 8 L54 24 Q58 38 48 50 Q40 58 32 58 Q24 58 16 50 Q6 38 10 24Z" fill="#c98a2e" stroke="#F5D477" strokeWidth="1.6" />
    <path d="M15 13 L22 18 L16 22Z M49 13 L42 18 L48 22Z" fill="#2a1604" />
    <path d="M24 17 Q32 13 40 17 Q36 22 32 22 Q28 22 24 17Z" fill="#e0a850" />
    <g fill="none" stroke="#2a1604" strokeWidth="1.6">{[[16, 30], [13, 40], [20, 46], [48, 30], [51, 40], [44, 46], [24, 24], [40, 24]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" />)}</g>
    <path d="M18 31 Q23 26 29 31 Q23 35 18 31Z M46 31 Q41 26 35 31 Q41 35 46 31Z" fill="#06231a" stroke="#2a1604" strokeWidth="1" />
    <circle cx="23.5" cy="31" r="2.3" fill="#35C88A" /><circle cx="40.5" cy="31" r="2.3" fill="#35C88A" />
    <path d="M22.5 31 h2 M39.5 31 h2" stroke="#000" strokeWidth="1.6" />
    <path d="M32 33 L27 41 H37Z" fill="#3a1a14" />
    <path d="M32 41 V45 M24 46 Q32 52 40 46" fill="none" stroke="#2a1604" strokeWidth="1.6" />
    <path d="M28 46.5 l1.6 5 l1.6 -4.5 M36 46.5 l-1.6 5 l-1.6 -4.5" fill="#f4f2ec" stroke="#8d959b" strokeWidth=".5" />
    <path d="M8 40 l9 -1 M8 44 l9 -1.5 M56 40 l-9 -1 M56 44 l-9 -1.5" stroke="#f4f2ec" strokeWidth=".7" opacity=".8" />
  </g>),  helios: (<g><circle cx="32" cy="32" r="12" fill="currentColor" opacity=".35" stroke="currentColor" strokeWidth="2.5" /><path d="M32 6 L35 18 H29 Z M32 58 L29 46 H35 Z M6 32 L18 29 V35 Z M58 32 L46 35 V29 Z" fill="currentColor" /><circle cx="32" cy="32" r="5" fill="currentColor" /><path d="M42 42 L54 54" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></g>),
  chronos: (<g><circle cx="32" cy="32" r="22" fill="currentColor" opacity=".15" stroke="currentColor" strokeWidth="2.5" /><path d="M32 18 V32 L42 38" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M32 6 V10 M32 54 V58 M6 32 H10 M54 32 H58" stroke="currentColor" strokeWidth="2.5" /><path d="M20 12 h6 v4 h-6 z M38 48 h6 v4 h-6 z" fill="currentColor" opacity=".6" /></g>),
  ahtzib: (<g><path d="M46 8 C40 18 30 30 18 46 L16 52 L22 50 C38 38 48 24 52 12 Z" fill="currentColor" opacity=".85" /><path d="M18 46 L12 58" stroke="currentColor" strokeWidth="2.5" /><path d="M10 14 h22 M10 22 h14 M10 30 h10" stroke="currentColor" strokeWidth="2.2" opacity=".6" /><path d="M36 54 h18" stroke="currentColor" strokeWidth="2.5" /></g>),
  xray: (<g><rect x="12" y="10" width="40" height="44" rx="4" fill="currentColor" opacity=".15" stroke="currentColor" strokeWidth="2.5" /><path d="M20 22 h24 M20 30 h24 M20 38 h14" stroke="currentColor" strokeWidth="2.4" /><circle cx="42" cy="42" r="9" fill="#031013" stroke="currentColor" strokeWidth="3" /><path d="M49 49 L57 57" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /><path d="M38 42 h8 M42 38 v8" stroke="currentColor" strokeWidth="2" /></g>),
  redteam: (<g><path d="M14 52 L44 12 M50 52 L20 12" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><path d="M10 14 L20 12 L14 22 Z M54 14 L44 12 L50 22 Z" fill="currentColor" /><circle cx="32" cy="32" r="6" fill="#031013" stroke="currentColor" strokeWidth="2.5" /><path d="M32 28 V36 M28 32 H36" stroke="currentColor" strokeWidth="2" /></g>),
  aegis: (<g><path d="M32 6 L52 14 V32 C52 46 42 54 32 58 C22 54 12 46 12 32 V14 Z" fill="currentColor" opacity=".18" stroke="currentColor" strokeWidth="3" /><path d="M32 18 V46 M22 24 H42 M23 24 L19 34 H27 Z M41 24 L37 34 H45 Z" stroke="currentColor" strokeWidth="2.2" fill="none" /></g>),
};

/** Individual medallion avatar per agent: metallic gold ring, hue glow, carved-fret border and a unique emblem. */
export function AgentAvatar({ agent, size = 64, className }: { agent: AgentKey; size?: number; className?: string }) {
  const m = AGENT_META[agent];
  const id = `av-${agent}`;
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" className={className} role="img" aria-label={`${m.name}: ${m.title}`}>
      <defs>
        <radialGradient id={id} cx=".5" cy=".4" r=".7"><stop offset="0" stopColor={m.hue} stopOpacity=".38" /><stop offset="1" stopColor="#021113" /></radialGradient>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F5D477" /><stop offset=".5" stopColor="#B8892B" /><stop offset="1" stopColor="#F5D477" /></linearGradient>
      </defs>
      <circle cx="36" cy="36" r="35" fill="#031013" stroke={`url(#${id}-r)`} strokeWidth="2.6" /><circle cx="36" cy="36" r="33" fill={`url(#${id})`} /><circle cx="36" cy="36" r="31.5" fill="none" stroke="#00D9D0" strokeOpacity=".35" strokeWidth=".8" />
      <circle cx="36" cy="36" r="30" fill="none" stroke={m.hue2} strokeOpacity=".45" strokeDasharray="2 4" />
      <g stroke={m.hue2} strokeOpacity=".55" strokeWidth="1">{Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180; return <path key={i} d={`M${(36 + Math.cos(a) * 29).toFixed(2)} ${(36 + Math.sin(a) * 29).toFixed(2)} L${(36 + Math.cos(a) * 31).toFixed(2)} ${(36 + Math.sin(a) * 31).toFixed(2)}`} />; })}</g>
      <g transform="translate(4 4)" style={{ color: m.hue, filter: `drop-shadow(0 0 2.5px ${m.hue}99)` }}>{GLYPH[agent]}</g>
    </svg>
  );
}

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
  // woman guardian: face with feathered headdress
  ixbal: (<g><path d="M32 12 C22 12 18 22 20 32 C21 40 26 46 32 46 C38 46 43 40 44 32 C46 22 42 12 32 12Z" fill="currentColor" opacity=".25" /><path d="M20 24 C20 10 44 10 44 24 C40 18 24 18 20 24Z" fill="currentColor" /><path d="M14 28 L22 10 M50 28 L42 10 M32 6 V14 M24 8 L28 14 M40 8 L36 14" stroke="currentColor" strokeWidth="2" /><path d="M26 30 q2 -2 4 0 M34 30 q2 -2 4 0 M29 38 q3 2 6 0" stroke="currentColor" strokeWidth="1.8" fill="none" /><path d="M20 46 q12 12 24 0" stroke="currentColor" strokeWidth="2" fill="none" /></g>),
  kin: (<g><circle cx="32" cy="32" r="9" fill="currentColor" /><path d="M32 8 V18 M32 46 V56 M8 32 H18 M46 32 H56 M15 15 L22 22 M42 42 L49 49 M49 15 L42 22 M22 42 L15 49" stroke="currentColor" strokeWidth="3" /><path d="M24 54 h16 M26 58 h12" stroke="currentColor" strokeWidth="1.6" opacity=".7" /></g>),
  balam: (<g><path d="M10 22 L18 10 L24 20 Q32 16 40 20 L46 10 L54 22 Q58 34 50 46 Q42 56 32 56 Q22 56 14 46 Q6 34 10 22Z" fill="currentColor" opacity=".3" stroke="currentColor" strokeWidth="2" /><circle cx="24" cy="30" r="3.4" fill="currentColor" /><circle cx="40" cy="30" r="3.4" fill="currentColor" /><path d="M32 34 L28 42 H36 Z M24 46 Q32 50 40 46" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="18" cy="38" r="1.6" /><circle cx="46" cy="38" r="1.6" /><circle cx="22" cy="16" r="1.4" /><circle cx="42" cy="16" r="1.4" /></g>),
  helios: (<g><circle cx="32" cy="32" r="12" fill="currentColor" opacity=".35" stroke="currentColor" strokeWidth="2.5" /><path d="M32 6 L35 18 H29 Z M32 58 L29 46 H35 Z M6 32 L18 29 V35 Z M58 32 L46 35 V29 Z" fill="currentColor" /><circle cx="32" cy="32" r="5" fill="currentColor" /><path d="M42 42 L54 54" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></g>),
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
      <circle cx="36" cy="36" r="34" fill={`url(#${id})`} stroke={`url(#${id}-r)`} strokeWidth="2.4" />
      <circle cx="36" cy="36" r="30" fill="none" stroke={m.hue2} strokeOpacity=".45" strokeDasharray="2 4" />
      <g transform="translate(4 4)" style={{ color: m.hue }}>{GLYPH[agent]}</g>
    </svg>
  );
}

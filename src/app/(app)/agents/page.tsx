import { ArrowRight, Cpu } from "lucide-react";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { AgentCard, type AgentSpec } from "@/components/ui/AgentCard";
import { FadeIn, StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";

const CATALOG: AgentSpec[] = [
  {
    id: "ixbal-core",
    name: "IXBAL CORE",
    specialty: { es: "Orquestación", en: "Orchestration" },
    role: {
      es: "Clasifica el documento, selecciona agentes, consolida hallazgos y calcula el índice orientativo.",
      en: "Classifies the document, dispatches agents, consolidates findings and computes the indicative index.",
    },
    hue: "#C6A15B",
  },
  {
    id: "xray",
    name: "X-RAY",
    specialty: { es: "Estructura y lógica", en: "Structure & logic" },
    role: {
      es: "Detecta contradicciones, numeración rota, campos incompletos y referencias cruzadas.",
      en: "Detects contradictions, broken numbering, incomplete fields and cross-references.",
    },
    hue: "#35C6A0",
  },
  {
    id: "kin",
    name: "KIN",
    specialty: { es: "Marco normativo", en: "Statutory refs" },
    role: {
      es: "Identifica citas legales y jurisdicción; enlaza con HELIOS cuando se consultan fuentes oficiales.",
      en: "Identifies legal citations and jurisdiction; pairs with HELIOS when official sources are queried.",
    },
    hue: "#E5C98B",
  },
  {
    id: "balam",
    name: "BALAM",
    specialty: { es: "Riesgo contractual", en: "Contractual risk" },
    role: {
      es: "Señala indicadores de riesgo o desequilibrio contractual (no confirma fraude ni invalidez).",
      en: "Flags contractual risk or imbalance indicators (does not confirm fraud or invalidity).",
    },
    hue: "#E85D65",
  },
  {
    id: "chronos",
    name: "CHRONOS",
    specialty: { es: "Cronología forense", en: "Forensic timeline" },
    role: {
      es: "Extrae fechas, ordena eventos y detecta contradicciones temporales (lectura preliminar).",
      en: "Extracts dates, orders events and detects temporal contradictions (preliminary reading).",
    },
    hue: "#35C6A0",
  },
  {
    id: "ahtzib",
    name: "AH TZ’IB",
    specialty: { es: "Concordancia y estilo", en: "Agreement & style" },
    role: {
      es: "Revisa concordancia y ortografía mecánica sin alterar hechos ni obligaciones.",
      en: "Checks grammatical agreement and mechanical spelling without altering facts or obligations.",
    },
    hue: "#F5F1E8",
  },
  {
    id: "helios",
    name: "HELIOS",
    specialty: { es: "Verificación oficial", en: "Official evidence" },
    role: {
      es: "Recupera evidencia en fuentes oficiales permitidas mediante fetch SSRF-safe y trazabilidad.",
      en: "Retrieves evidence from allowlisted official sources via SSRF-safe fetch with provenance.",
    },
    hue: "#E5C98B",
  },
  {
    id: "redteam",
    name: "RED TEAM",
    specialty: { es: "Auditoría adversarial", en: "Adversarial audit" },
    role: {
      es: "Audita hallazgos de forma independiente: puede degradar, objetar o rechazar falsos positivos.",
      en: "Independently audits findings: may downgrade, dissent on or reject false positives.",
    },
    hue: "#E85D65",
  },
  {
    id: "aegis",
    name: "AEGIS",
    specialty: { es: "Seguridad documental", en: "Document security" },
    role: {
      es: "Detecta intentos de inyección de instrucciones dirigidas a IA dentro de documentos no confiables.",
      en: "Detects prompt-injection attempts embedded inside untrusted document text.",
    },
    hue: "#35C6A0",
  },
];

const PIPELINE_STEPS = {
  es: [
    "Documento (no confiable)",
    "IXBAL CORE",
    "6 Agentes en paralelo",
    "HELIOS",
    "RED TEAM",
    "Revisión humana",
  ],
  en: [
    "Document (untrusted)",
    "IXBAL CORE",
    "6 Agents in parallel",
    "HELIOS",
    "RED TEAM",
    "Human review",
  ],
};

export default async function Agents() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const analyses = await listAnalysesFor(user);
  const runs = analyses.flatMap((a) => a.runs);

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
              {es ? "Arquitectura Multiagente" : "Multi-Agent Architecture"}
            </p>
            <h1 className="mt-1 font-display text-3xl gold-text">
              {es ? "Agentes IXBAL" : "IXBAL Agents"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-silver">
              {es
                ? `Estados calculados únicamente a partir de las ejecuciones reales almacenadas (${analyses.length} análisis). No se muestra actividad simulada.`
                : `States computed strictly from stored real runs (${analyses.length} analyses). No simulated activity is shown.`}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-deep/80 px-3 py-1.5 text-xs text-gold-lum">
            <Cpu size={14} className="text-jade" aria-hidden />
            {es ? "9 agentes especializados" : "9 specialized agents"}
          </span>
        </div>
      </FadeIn>

      {/* Pipeline Flow */}
      <div
        className="bento-card flex flex-wrap items-center gap-2 p-4 text-xs"
        aria-label={es ? "Flujo de comunicación" : "Communication pipeline"}
      >
        {PIPELINE_STEPS[lang].map((step, i, arr) => (
          <span key={step} className="flex items-center gap-2">
            <span className="rounded-lg border border-gold/30 bg-obsidian/70 px-2.5 py-1 text-ivory">
              {step}
            </span>
            {i < arr.length - 1 && (
              <ArrowRight size={14} className="text-jade" aria-hidden />
            )}
          </span>
        ))}
      </div>

      {/* Agents Grid */}
      <StaggerGrid className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATALOG.map((spec) => (
          <StaggerItem key={spec.id} className="flex">
            <AgentCard spec={spec} runs={runs} lang={lang} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}

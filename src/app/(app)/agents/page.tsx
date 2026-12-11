import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AGENT_META, AgentAvatar, type AgentKey } from "@/components/AgentAvatar";
import { requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";

// Maps catalogue entries to the agent ids stored in real runs/findings.
const ORDER: { key: AgentKey; ids: string[] }[] = [
  { key: "ixbal", ids: ["ixbal-core", "ixbal", "core"] },
  { key: "xray", ids: ["xray"] },
  { key: "kin", ids: ["kin"] },
  { key: "balam", ids: ["balam"] },
  { key: "chronos", ids: ["chronos"] },
  { key: "ahtzib", ids: ["ahtzib"] },
  { key: "helios", ids: ["helios"] },
  { key: "redteam", ids: ["redteam"] },
  { key: "aegis", ids: ["aegis"] },
];

export default async function Agents() {
  const user = await requireUser();
  const analyses = await listAnalysesFor(user);
  const runs = analyses.flatMap((a) => a.runs);
  const findings = analyses.flatMap((a) => a.findings);
  const sources = analyses.filter((a) => a.mode !== "deterministic").length;

  return (
    <div className="space-y-6" data-testid="agents-center">
      <header>
        <h1 className="font-display text-3xl gold-text">Centro de mando de agentes</h1>
        <p className="mt-2 max-w-3xl text-sm text-silver">
          IXBAL coordina a los agentes. Todo lo que aparece se calcula a partir de {analyses.length} análisis y {runs.length} ejecuciones reales almacenadas: no hay actividad simulada.
          En modo determinista los agentes usan reglas y el catálogo local; la verificación contra fuentes oficiales (KIN + HELIOS, Cámara de Diputados) se activa en los modos local-privado e híbrido ({sources} análisis lo usaron).
          Ningún modelo generativo está conectado en el despliegue en la nube.
        </p>
      </header>

      <div className="stone flex flex-wrap items-center gap-2 p-4 text-xs" aria-label="Flujo de comunicación">
        {["Documento (dato no confiable)", "AEGIS (higiene)", "IXBAL", "X-RAY · CHRONOS · KIN · BALAM · AH TZ’IB", "HELIOS", "RED TEAM", "Revisión humana"].map((s, i, arr) => (
          <span key={s} className="flex items-center gap-2"><span className="rounded border border-gold/40 px-2 py-1">{s}</span>{i < arr.length - 1 && <ArrowRight size={14} className="text-turquoise" aria-hidden />}</span>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ORDER.map(({ key, ids }) => {
          const m = AGENT_META[key];
          const mine = runs.filter((r) => ids.includes(r.agent));
          const done = mine.filter((r) => r.status === "completed");
          const errors = mine.filter((r) => ["failed", "timeout", "cancelled"].includes(r.status));
          const fs = findings.filter((f) => ids.includes(f.agent));
          const ev = fs.reduce((s, f) => s + f.evidence.length, 0);
          const last = mine.map((r) => r.startedAt).sort().at(-1);
          const avg = done.length ? Math.round(done.reduce((s, r) => s + r.durationMs, 0) / done.length) : null;
          const active = mine.length > 0;
          return (
            <Link key={key} href={`/agents/${key}`} aria-label={`Abrir espacio de trabajo de ${m.name}`} className="stone relative block overflow-hidden p-4 text-sm transition hover:border-turquoise/70 hover:shadow-[0_0_30px_-8px_#00d9d0]" data-testid={`agent-${key === "xray" ? "xray" : key === "ixbal" ? "ixbal-core" : key}`} style={{ boxShadow: `0 0 0 1px ${m.hue}33, 0 10px 40px -20px ${m.hue}88` }}>
              <div className="flex items-center gap-3">
                <AgentAvatar agent={key} size={68} />
                <div className="min-w-0">
                  <h2 className="font-display text-xl" style={{ color: m.hue }}>{m.name}</h2>
                  <p className="text-xs text-silver">{m.title}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-silver/70"><span aria-hidden className={`h-2 w-2 rounded-full ${active ? "bg-turquoise" : "bg-white/20"}`} />{active ? `Ejecutado ${mine.length} vez/veces` : "Sin ejecuciones registradas"}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-silver">{m.specialty}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-silver/80">
                <dt>Hallazgos emitidos</dt><dd>{fs.length || mine.reduce((s, r) => s + r.findings, 0)}</dd>
                <dt>Evidencias vinculadas</dt><dd>{ev}</dd>
                <dt>Duración media</dt><dd>{avg === null ? "—" : `${avg} ms`}</dd>
                <dt>Errores observados</dt><dd>{errors.length}</dd>
                <dt>Actividad reciente</dt><dd>{last ? new Date(last).toLocaleString("es-MX") : "—"}</dd>
              </dl>
            <p className="mt-3 text-right text-xs text-turquoise">Abrir espacio de trabajo →</p></Link>
          );
        })}
      </div>
    </div>
  );
}

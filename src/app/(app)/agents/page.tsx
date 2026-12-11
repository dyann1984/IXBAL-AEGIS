import { ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listAnalyses } from "@/store/local";

const CATALOG = [
  { id: "ixbal-core", name: "IXBAL CORE", role: "Orquestador: clasifica, selecciona agentes, consolida y calcula el índice", hue: "#D4AF37" },
  { id: "xray", name: "X-RAY", role: "Contradicciones, numeración, campos incompletos, referencias cruzadas", hue: "#00D9D0" },
  { id: "kin", name: "KIN", role: "Referencias legales y jurisdicción (sin consulta oficial aún)", hue: "#F5D477" },
  { id: "balam", name: "BALAM", role: "Indicadores de riesgo contractual (no confirma fraude)", hue: "#E85D65" },
  { id: "chronos", name: "CHRONOS", role: "Fechas, cronología y contradicciones temporales (preliminar)", hue: "#35C88A" },
  { id: "ahtzib", name: "AH TZ’IB", role: "Concordancia y ortografía mecánica, sin alterar hechos", hue: "#D8DDE1" },
  { id: "helios", name: "HELIOS", role: "Contrato de verificación de evidencias; recuperación léxica lista, híbrida pendiente", hue: "#F5D477" },
  { id: "redteam", name: "RED TEAM", role: "Auditoría independiente: puede degradar o rechazar hallazgos", hue: "#E85D65" },
  { id: "aegis", name: "AEGIS", role: "Seguridad del contenido: detecta instrucciones dirigidas a IA", hue: "#00D9D0" },
];

export default async function Agents() {
  const user = await requireUser();
  const analyses = await listAnalyses(user.id);
  const runs = analyses.flatMap((a) => a.runs.map((r) => ({ ...r, at: r.startedAt })));
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">Agentes IXBAL</h1>
      <p className="max-w-2xl text-sm text-silver">Estados calculados a partir de las ejecuciones reales almacenadas ({analyses.length} análisis). No se muestra actividad simulada. Todos los agentes de esta versión son deterministas: no hay modelos de IA conectados.</p>

      <div className="panel flex flex-wrap items-center gap-2 p-4 text-xs" aria-label="Flujo de comunicación">
        {["Documento (no confiable)", "IXBAL CORE", "X-RAY · CHRONOS · KIN · BALAM · AH TZ’IB · AEGIS (en paralelo)", "HELIOS", "RED TEAM", "Revisión humana"].map((s, i, arr) => (
          <span key={s} className="flex items-center gap-2"><span className="rounded border border-gold/40 px-2 py-1">{s}</span>{i < arr.length - 1 && <ArrowRight size={14} className="text-turquoise" aria-hidden />}</span>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATALOG.map((c) => {
          const mine = runs.filter((r) => r.agent === c.id);
          const done = mine.filter((r) => r.status === "completed");
          const errors = mine.filter((r) => ["failed", "timeout", "cancelled"].includes(r.status));
          const last = mine.map((r) => r.at).sort().at(-1);
          const avg = done.length ? Math.round(done.reduce((s, r) => s + r.durationMs, 0) / done.length) : null;
          return (
            <article key={c.id} className="panel p-4 text-sm" data-testid={`agent-${c.id}`}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg border font-display text-xs" style={{ borderColor: c.hue, color: c.hue }}>{c.name.slice(0, 2)}</span>
                <div><h2 className="font-display text-lg text-gold-lum">{c.name}</h2><p className="text-[11px] text-silver/60">{mine.length ? "activo en ejecuciones previas" : "sin ejecuciones registradas"}</p></div>
              </div>
              <p className="mt-2 text-xs text-silver">{c.role}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-silver/80">
                <dt>Tareas completadas</dt><dd>{done.length}</dd>
                <dt>Hallazgos emitidos</dt><dd>{mine.reduce((s, r) => s + r.findings, 0)}</dd>
                <dt>Duración media</dt><dd>{avg === null ? "—" : `${avg} ms`}</dd>
                <dt>Errores observados</dt><dd>{errors.length}</dd>
                <dt>Última actividad</dt><dd>{last ? new Date(last).toLocaleString("es-MX") : "—"}</dd>
              </dl>
            </article>
          );
        })}
      </div>
    </div>
  );
}

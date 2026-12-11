import Link from "next/link";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";

/** Functional timeline: every date the pipeline extracted, per document, in chronological order. Provisional by design. */
export default async function Page() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const analyses = await listAnalysesFor(user);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">{es ? "Cronograma" : "Timeline"}</h1>
      <p className="max-w-2xl text-sm text-silver">{es
        ? "Fechas extraídas de cada documento por CHRONOS. Son lecturas del texto, no plazos legales verificados: toda fecha debe confirmarla una persona."
        : "Dates extracted from each document by CHRONOS. They are readings of the text, not verified legal deadlines: every date needs human confirmation."}</p>
      {analyses.length === 0 && <p className="panel p-5 text-sm text-silver/70">{es ? "Sin documentos analizados." : "No analysed documents."}</p>}
      {analyses.map((a) => {
        const events = [...a.timeline].sort((x, y) => x.iso.localeCompare(y.iso));
        const chrono = a.findings.filter((f) => f.agent === "chronos");
        return (
          <section key={a.id} className="panel p-4" data-testid="timeline">
            <h2 className="font-display text-lg text-gold-lum"><Link href={`/review/${a.id}`} className="hover:underline">{a.documentName}</Link></h2>
            {events.length === 0 ? <p className="mt-2 text-sm text-silver/70">{es ? "No se detectaron fechas." : "No dates detected."}</p> : (
              <ol className="mt-3 space-y-1 border-l border-gold/30 pl-4 text-sm">
                {events.map((e, i) => <li key={i}><span className="font-mono text-turquoise">{e.iso}</span> · {e.raw} <span className="text-xs text-silver/60">({es ? "pág." : "p."} {e.page})</span></li>)}
              </ol>
            )}
            {chrono.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-risk">
                {chrono.map((f) => <li key={f.id}>⚠ {f.explanation}</li>)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
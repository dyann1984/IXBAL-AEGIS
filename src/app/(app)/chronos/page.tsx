import Link from "next/link";
import { CalendarClock, AlertTriangle } from "lucide-react";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { FadeIn, StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";

/** Functional timeline: every date the pipeline extracted, per document, in chronological order. Provisional by design. */
export default async function Page() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const analyses = await listAnalysesFor(user);

  return (
    <div className="space-y-6">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
          IXBAL CHRONOS
        </p>
        <h1 className="mt-1 font-display text-3xl gold-text">
          {es ? "Cronograma Forense" : "Forensic Timeline"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {es
            ? "Fechas extraídas de cada documento por CHRONOS. Son lecturas del texto, no plazos legales verificados: toda fecha debe confirmarla una persona."
            : "Dates extracted from each document by CHRONOS. They are readings of the text, not verified legal deadlines: every date needs human confirmation."}
        </p>
      </FadeIn>

      {analyses.length === 0 && (
        <div className="bento-card p-8 text-center">
          <CalendarClock size={28} className="mx-auto text-gold/60" aria-hidden />
          <p className="mt-3 text-sm text-silver/80">
            {es ? "Sin documentos analizados." : "No analysed documents."}
          </p>
        </div>
      )}

      <StaggerGrid className="space-y-4">
        {analyses.map((a) => {
          const events = [...a.timeline].sort((x, y) => x.iso.localeCompare(y.iso));
          const chrono = a.findings.filter((f) => f.agent === "chronos");
          return (
            <StaggerItem key={a.id}>
              <section className="bento-card p-5" data-testid="timeline">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 pb-3">
                  <h2 className="font-display text-lg text-gold-lum">
                    <Link href={`/review/${a.id}`} className="hover:underline">
                      {a.documentName}
                    </Link>
                  </h2>
                  <span className="rounded-full border border-gold/25 bg-obsidian/70 px-2.5 py-0.5 font-mono text-xs text-silver">
                    {events.length} {es ? "eventos" : "events"}
                  </span>
                </div>

                {events.length === 0 ? (
                  <p className="mt-3 text-sm text-silver/70">
                    {es ? "No se detectaron fechas." : "No dates detected."}
                  </p>
                ) : (
                  <ol className="mt-4 space-y-2.5 border-l border-gold/35 pl-4 text-sm">
                    {events.map((e, i) => (
                      <li key={i} className="relative">
                        <span
                          className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-gold bg-obsidian"
                          aria-hidden
                        />
                        <span className="font-mono text-xs text-jade">{e.iso}</span>
                        <span className="mx-2 text-ivory">{e.raw}</span>
                        <span className="text-xs text-muted">
                          ({es ? "pág." : "p."} {e.page})
                        </span>
                      </li>
                    ))}
                  </ol>
                )}

                {chrono.length > 0 && (
                  <ul className="mt-4 space-y-1.5 rounded-xl border border-risk/30 bg-risk/5 p-3 text-xs text-risk">
                    {chrono.map((f) => (
                      <li key={f.id} className="flex items-start gap-2">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
                        <span>{f.explanation}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </StaggerItem>
          );
        })}
      </StaggerGrid>
    </div>
  );
}

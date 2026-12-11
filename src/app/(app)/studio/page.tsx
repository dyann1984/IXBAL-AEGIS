import Link from "next/link";
import { CheckCircle2, Clock, FileDiff, FileText, ArrowRight } from "lucide-react";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export default async function StudioPage() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const analyses = await listAnalysesFor(user);

  const capabilities = [
    {
      ready: true,
      title: es ? "Comparación original → corregida" : "Original → corrected comparison",
      desc: es
        ? "Operativo dentro de cada revisión (/review/[id]): genera copia corregida sin alterar el original."
        : "Operational inside each review (/review/[id]): generates a corrected copy without altering the original.",
    },
    {
      ready: true,
      title: es ? "Exportación .txt y reporte .md" : ".txt export & .md report",
      desc: es
        ? "Operativo en el espacio de revisión con trazabilidad de cambios aceptados y rechazados."
        : "Operational in the review workspace with full trace of accepted and rejected edits.",
    },
    {
      ready: false,
      title: es ? "Conversión Word / PDF y redline visual" : "Word / PDF conversion & visual redline",
      desc: es
        ? "Programado para MISSION 004 (DOC STUDIO). No se muestran conversiones simuladas."
        : "Scheduled for MISSION 004 (DOC STUDIO). No simulated conversions are shown.",
    },
    {
      ready: false,
      title: es ? "Edición documental enriquecida" : "Rich document editing",
      desc: es
        ? "Programado para MISSION 004. Usa el editor por hallazgo en Revisión para editar propuestas."
        : "Scheduled for MISSION 004. Use the per-finding editor in Review to customize proposals.",
    },
  ];

  return (
    <div className="space-y-6">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">DOC STUDIO</p>
        <h1 className="mt-1 font-display text-3xl gold-text">
          {es ? "Estudio Documental" : "Document Studio"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {es
            ? "Estado real de capacidades documentales. Solo se muestran como operativas las funciones conectadas al motor actual."
            : "Honest status of document capabilities. Only functions connected to the current engine are shown as operational."}
        </p>
      </FadeIn>

      <div className="grid gap-4 md:grid-cols-2">
        {capabilities.map((c) => (
          <article key={c.title} className="bento-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base text-gold-lum">{c.title}</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] ${
                  c.ready
                    ? "border-jade/45 bg-jade/10 text-jade"
                    : "border-gold/30 bg-gold/10 text-gold-lum"
                }`}
              >
                {c.ready ? <CheckCircle2 size={12} aria-hidden /> : <Clock size={12} aria-hidden />}
                {c.ready ? (es ? "Operativo" : "Operational") : "MISSION 004"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-silver">{c.desc}</p>
          </article>
        ))}
      </div>

      <section className="bento-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileDiff size={18} className="text-jade" aria-hidden />
            <h2 className="font-display text-lg text-gold-lum">
              {es ? "Abrir revisión documental" : "Open document review"}
            </h2>
          </div>
          <Link href="/review/new" className="btn-ghost text-xs">
            {es ? "Nueva revisión" : "New review"}
          </Link>
        </div>

        {analyses.length === 0 ? (
          <p className="mt-3 text-sm text-silver/70">
            {es
              ? "Analiza un documento primero para generar versiones corregidas y reportes."
              : "Analyze a document first to generate corrected versions and reports."}
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {analyses.slice(0, 6).map((a) => (
              <li key={a.id}>
                <Link
                  href={`/review/${a.id}`}
                  className="flex items-center justify-between rounded-xl border border-gold/20 bg-obsidian/60 p-3 text-sm transition hover:border-jade/50"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText size={15} className="shrink-0 text-gold-lum" aria-hidden />
                    <span className="truncate text-ivory">{a.documentName}</span>
                  </span>
                  <ArrowRight size={14} className="shrink-0 text-jade" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getLang } from "@/lib/auth";
import { DEMO_DOCUMENT } from "@/lib/demo-document";
import { t } from "@/lib/i18n";

export default async function Demo() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <main className="mx-auto max-w-4xl p-6 md:p-10">
      <Link href="/" aria-label="IXBAL AEGIS"><Logo variant="compact" className="h-12 w-48" /></Link>
      <h1 className="mt-6 font-display text-3xl gold-text">{t(lang, "demo_title")}</h1>
      <p className="mt-2 text-silver">{t(lang, "demo_sub")}</p>

      <div role="note" className="panel mt-6 border-turquoise/40 p-4 text-sm">
        {es
          ? "Estado MISSION 001: el análisis multiagente aún no está implementado. Aquí solo se muestra el documento sintético de prueba con sus errores intencionales documentados. No hay resultados de IA ni análisis precalculados."
          : "MISSION 001 status: multi-agent analysis is not implemented yet. Only the synthetic test document is shown, with its documented intentional errors. There are no AI results or precomputed analyses."}
      </div>

      <article className="panel mt-6 p-6">
        <h2 className="font-display text-xl text-gold-lum">{DEMO_DOCUMENT.title}</h2>
        <p className="text-xs text-silver/60">{es ? "Documento 100 % sintético. Personas y datos ficticios." : "100% synthetic document. Fictitious people and data."}</p>
        <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-warm">{DEMO_DOCUMENT.text}</pre>
      </article>

      <section className="panel mt-6 p-6">
        <h2 className="font-display text-lg text-gold-lum">{es ? "Errores intencionales (clave de evaluación)" : "Intentional errors (evaluation key)"}</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-silver">
          {DEMO_DOCUMENT.seededErrors.map((e) => (
            <li key={e.id}><span className="text-turquoise">{e.type}</span> — {es ? e.es : e.en}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}

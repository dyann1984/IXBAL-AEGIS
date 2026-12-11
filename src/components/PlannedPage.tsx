import { Hammer } from "lucide-react";
import { t, type Lang } from "@/lib/i18n";

/** Honest placeholder for routes whose engine is scheduled for a later mission. */
export function PlannedPage({
  lang, title, mission, description,
}: { lang: Lang; title: string; mission: string; description: string }) {
  return (
    <div>
      <h1 className="font-display text-3xl gold-text">{title}</h1>
      <div className="panel mt-6 flex items-start gap-4 p-6">
        <Hammer className="mt-1 shrink-0 text-turquoise" aria-hidden />
        <div>
          <p className="text-sm text-turquoise">
            {t(lang, "planned")} {mission}
          </p>
          <p className="mt-2 text-silver">{description}</p>
          <p className="mt-3 text-xs text-silver/60">
            {lang === "es"
              ? "Esta sección no ejecuta análisis todavía. No se muestran resultados simulados."
              : "This section does not run analysis yet. No simulated results are shown."}
          </p>
        </div>
      </div>
    </div>
  );
}

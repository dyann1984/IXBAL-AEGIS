import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ReviewView } from "@/components/ReviewView";
import { parsedFromText } from "@/core/extract";
import { analyzeDocument } from "@/core/orchestrator";
import { getLang } from "@/lib/auth";
import { DEMO_DOCUMENT } from "@/lib/demo-document";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic"; // executed live on every visit; nothing is precomputed

export default async function Demo() {
  const lang = await getLang();
  const es = lang === "es";
  const analysis = await analyzeDocument(parsedFromText(DEMO_DOCUMENT.text), {
    name: "contrato-sintetico.txt", mime: "text/plain", sha256: "0".repeat(64), sizeBytes: DEMO_DOCUMENT.text.length,
  });
  return (
    <main className="mx-auto max-w-7xl space-y-4 p-4 md:p-8">
      <Link href="/" aria-label="IXBAL AEGIS"><Logo variant="compact" className="h-12 w-48" /></Link>
      <h1 className="font-display text-3xl gold-text">{t(lang, "demo_title")}</h1>
      <p className="text-silver">{t(lang, "demo_sub")}</p>
      <div role="note" className="panel border-turquoise/40 p-3 text-sm">
        {es
          ? "El pipeline real (agentes deterministas) se ejecutó ahora mismo sobre un documento 100 % sintético. No hay modelos de IA ni resultados precalculados. Las decisiones se guardan solo en tu navegador."
          : "The real pipeline (deterministic agents) just ran on a 100% synthetic document. No AI models and no precomputed results. Decisions stay in your browser only."}
      </div>
      <ReviewView analysis={analysis} initialDecisions={{}} mode="demo" />
    </main>
  );
}

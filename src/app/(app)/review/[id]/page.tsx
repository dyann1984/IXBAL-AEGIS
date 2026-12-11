import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Resultados de revisión" : "Review results"}
      mission="MISSION 002–003"
      description={es ? "Vista previa con fragmentos resaltados, hallazgos por agente y correcciones aceptables o rechazables." : "Preview with highlighted fragments, findings by agent and accept/reject corrections."}
    />
  );
}

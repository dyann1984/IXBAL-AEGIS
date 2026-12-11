import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Cronograma" : "Timeline"}
      mission="MISSION 004"
      description={es ? "Líneas temporales, vencimientos y exportación ICS. Los plazos sin datos verificados se mostrarán como provisionales." : "Timelines, deadlines and ICS export. Deadlines without verified data will be shown as provisional."}
    />
  );
}

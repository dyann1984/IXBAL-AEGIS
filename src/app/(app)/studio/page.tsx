import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Doc Studio" : "Doc Studio"}
      mission="MISSION 004"
      description={es ? "Edición, conversión, comparación y exportación documental." : "Editing, conversion, comparison and document export."}
    />
  );
}

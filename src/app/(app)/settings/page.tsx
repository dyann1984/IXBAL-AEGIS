import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Configuración" : "Settings"}
      mission="MISSION 002"
      description={es ? "Idioma, privacidad, proveedores de IA autorizados y retención." : "Language, privacy, authorized AI providers and retention."}
    />
  );
}

import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Mis documentos" : "My documents"}
      mission="MISSION 002"
      description={es ? "Listado de documentos propios con historial de versiones (RLS por propietario)." : "Your own documents with version history (owner-scoped RLS)."}
    />
  );
}

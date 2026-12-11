import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Seguridad AEGIS" : "AEGIS Security"}
      mission="MISSION 005"
      description={es ? "Auditoría, eventos de seguridad, privacidad y retención." : "Audit trail, security events, privacy and retention."}
    />
  );
}

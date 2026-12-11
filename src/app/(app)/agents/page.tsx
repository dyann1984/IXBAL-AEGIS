import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Agentes IXBAL" : "IXBAL Agents"}
      mission="MISSION 002–003"
      description={es ? "IXBAL CORE, KIN, BALAM, HELIOS, CHRONOS, AH TZ'IB, X-RAY, RED TEAM y AEGIS con contratos de entrada y salida." : "IXBAL CORE, KIN, BALAM, HELIOS, CHRONOS, AH TZ'IB, X-RAY, RED TEAM and AEGIS with typed contracts."}
    />
  );
}

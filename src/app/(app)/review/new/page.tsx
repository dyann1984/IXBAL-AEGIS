import { PlannedPage } from "@/components/PlannedPage";
import { getLang } from "@/lib/auth";

export default async function Page() {
  const lang = await getLang();
  const es = lang === "es";
  return (
    <PlannedPage
      lang={lang}
      title={es ? "Nueva revisión" : "New review"}
      mission="MISSION 002"
      description={es ? "Carga de documentos, validación, SHA-256, extracción de texto y OCR." : "Document upload, validation, SHA-256, text extraction and OCR."}
    />
  );
}

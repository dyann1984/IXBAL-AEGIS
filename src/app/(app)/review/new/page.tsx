import Link from "next/link";
import { UploadPanel } from "@/components/UploadPanel";
import { ScannerPanel } from "@/components/ScannerPanel";
import { maxUploadBytes } from "@/core/ingest";
import { getLang, requireUser } from "@/lib/auth";
import { DEMO_CASES } from "@/demo/cases";
import { canPersist } from "@/store";

export default async function NewReview() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const local = canPersist(user);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">{es ? "Nueva revisión" : "New review"}</h1>
      {user.isDemo ? (
        <>
          <p className="max-w-2xl text-silver">{es
            ? "La demo no admite cargar documentos propios (para que nunca se usen datos reales). Elige uno de los expedientes ficticios: el análisis se ejecuta en vivo con el pipeline real."
            : "The demo does not accept your own uploads (so real data is never used). Pick one of the fictitious files: the analysis runs live on the real pipeline."}</p>
          <ul className="grid gap-4 md:grid-cols-2" data-testid="demo-cases">
            {DEMO_CASES.map((c) => (
              <li key={c.id} className="panel p-4 text-sm">
                <h2 className="font-display text-lg text-gold-lum">{c.title[lang]}</h2>
                <p className="mt-1 text-silver">{c.blurb[lang]}</p>
                <Link href={`/review/${c.id}`} className="btn-gold mt-3 inline-block" data-testid="open-case">{es ? "Analizar este expediente" : "Analyse this file"}</Link>
              </li>
            ))}
          </ul>
          <h2 className="font-display text-xl text-gold">{es ? "Escáner temporal (cámara y OCR local)" : "Temporary scanner (camera and local OCR)"}</h2>
          <div id="escaner" className="scroll-mt-4"><ScannerPanel mode="transient" /></div>
        </>
      ) : (
        <>
          <p className="max-w-2xl text-silver">Carga un documento para analizarlo antes de firmarlo o presentarlo. Flujo: cargar → procesar → analizar → verificar → resultados.</p>
          {local ? (
            <>
              <span id="cargar" className="block scroll-mt-4" /><UploadPanel maxMb={Math.round(maxUploadBytes() / 1048576)} />
              <h2 className="font-display text-xl text-gold">{es ? "Cámara y escáner (OCR en su navegador)" : "Camera and scanner (OCR in your browser)"}</h2>
              <div id="escaner" className="scroll-mt-4"><ScannerPanel mode="persist" /></div>
            </>
          ) : (
            <div role="alert" className="panel border-risk/50 p-5 text-sm text-risk">
              El almacenamiento privado no está disponible en esta sesión. Inicie sesión con una cuenta (no demo) o use el modo local de desarrollo.
            </div>
          )}
        </>
      )}
    </div>
  );
}
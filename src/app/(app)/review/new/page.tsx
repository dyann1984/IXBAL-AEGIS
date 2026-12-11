import Link from "next/link";
import { UploadPanel } from "@/components/UploadPanel";
import { maxUploadBytes } from "@/core/ingest";
import { getLang, requireUser } from "@/lib/auth";
import { DEMO_CASES } from "@/demo/cases";
import { localModeEnabled } from "@/store/local";

export default async function NewReview() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const local = localModeEnabled();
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
        </>
      ) : (
        <>
          <p className="max-w-2xl text-silver">Carga un documento para analizarlo antes de firmarlo o presentarlo. Flujo: cargar → procesar → analizar → verificar → resultados.</p>
          {local ? (
            <UploadPanel maxMb={Math.round(maxUploadBytes() / 1048576)} />
          ) : (
            <div role="alert" className="panel border-risk/50 p-5 text-sm text-risk">
              El almacenamiento privado en Supabase aún no está implementado en esta versión. La carga solo funciona en el modo local de desarrollo (AEGIS_DEV_BYPASS_AUTH=true).
            </div>
          )}
        </>
      )}
    </div>
  );
}
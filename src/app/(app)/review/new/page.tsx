import { UploadPanel } from "@/components/UploadPanel";
import { maxUploadBytes } from "@/core/ingest";
import { localModeEnabled } from "@/store/local";

export default function NewReview() {
  const local = localModeEnabled();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">Nueva revisión</h1>
      <p className="max-w-2xl text-silver">Carga un documento para analizarlo antes de firmarlo o presentarlo. Flujo: cargar → procesar → analizar → verificar → resultados.</p>
      {local ? (
        <UploadPanel maxMb={Math.round(maxUploadBytes() / 1048576)} />
      ) : (
        <div role="alert" className="panel border-risk/50 p-5 text-sm text-risk">
          El almacenamiento privado en Supabase aún no está implementado en esta versión. La carga solo funciona en el modo local de desarrollo (AEGIS_DEV_BYPASS_AUTH=true).
        </div>
      )}
    </div>
  );
}

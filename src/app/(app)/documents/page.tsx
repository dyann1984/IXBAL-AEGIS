import Link from "next/link";
import { DeleteDocButton } from "@/components/DeleteDocButton";
import { requireUser } from "@/lib/auth";
import { listAnalyses } from "@/store/local";

export default async function Documents() {
  const user = await requireUser();
  const list = await listAnalyses(user.id);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">Mis documentos</h1>
      {list.length === 0 ? (
        <p className="panel p-5 text-sm text-silver/70">Aún no has analizado documentos. <Link href="/review/new" className="text-turquoise underline">Nueva revisión</Link></p>
      ) : (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="panel flex items-center gap-3 p-3 text-sm">
              <Link href={`/review/${a.id}`} className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.documentName}</p>
                <p className="text-xs text-silver/60">{a.classification.type} · {a.findings.length} hallazgos · riesgo orientativo {a.risk.index}/100 · {new Date(a.createdAt).toLocaleString("es-MX")}</p>
              </Link>
              <DeleteDocButton id={a.id} />
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-silver/50">Modo local de desarrollo: los archivos están en una carpeta privada del equipo, separada por usuario.</p>
    </div>
  );
}

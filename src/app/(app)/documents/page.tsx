import Link from "next/link";
import { Lock } from "lucide-react";
import { DeleteDocButton } from "@/components/DeleteDocButton";
import { DemoResetButton } from "@/components/DemoResetButton";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";

export default async function Documents() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const list = await listAnalysesFor(user);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl gold-text">{es ? "Mis documentos" : "My documents"}</h1>
      {user.isDemo && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="panel flex-1 p-3 text-sm text-silver" data-testid="demo-docs-note">
            {es ? "Expedientes jurídicos 100 % ficticios. Los documentos base están protegidos: no se pueden eliminar ni modificar; tus decisiones de revisión sí se guardan y puedes restablecerlas."
                : "100% fictitious legal files. Base documents are protected: they cannot be deleted or modified; your review decisions are saved and can be reset."}
          </p>
          <DemoResetButton lang={lang} />
        </div>
      )}
      {list.length === 0 ? (
        <p className="panel p-5 text-sm text-silver/70">{es ? "Aún no has analizado documentos." : "You have not analysed any documents yet."} <Link href="/review/new" className="text-turquoise underline">{es ? "Nueva revisión" : "New review"}</Link></p>
      ) : (
        <ul className="space-y-2">
          {list.map((a) => (
            <li key={a.id} className="panel flex items-center gap-3 p-3 text-sm" data-testid="doc-item">
              <Link href={`/review/${a.id}`} className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.documentName}</p>
                <p className="text-xs text-silver/60">{a.classification.type} · {a.findings.length} {es ? "hallazgos" : "findings"} · {es ? "riesgo orientativo" : "indicative risk"} {a.risk.index}/100</p>
              </Link>
              {user.isDemo ? <span className="flex items-center gap-1 text-xs text-turquoise" title={es ? "Dato base protegido" : "Protected base data"}><Lock size={14} aria-hidden />{es ? "protegido" : "protected"}</span> : <DeleteDocButton id={a.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
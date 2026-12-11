import Link from "next/link";
import { Lock, FileText, ArrowUpRight, FilePlus2 } from "lucide-react";
import { DeleteDocButton } from "@/components/DeleteDocButton";
import { DemoResetButton } from "@/components/DemoResetButton";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { FadeIn, StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";

export default async function Documents() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const list = await listAnalysesFor(user);

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
              {es ? "Archivo Jurídico" : "Legal Repository"}
            </p>
            <h1 className="mt-1 font-display text-3xl gold-text">
              {es ? "Mis documentos" : "My documents"}
            </h1>
          </div>
          {!user.isDemo && (
            <Link href="/review/new" className="btn-gold inline-flex items-center gap-2 text-xs">
              <FilePlus2 size={15} aria-hidden />
              {es ? "Nueva revisión" : "New review"}
            </Link>
          )}
        </div>
      </FadeIn>

      {user.isDemo && (
        <div className="bento-card flex flex-wrap items-center gap-3 border-jade/35 p-4">
          <p className="flex-1 text-sm text-silver" data-testid="demo-docs-note">
            {es
              ? "Expedientes jurídicos 100 % ficticios. Los documentos base están protegidos: no se pueden eliminar ni modificar; tus decisiones de revisión sí se guardan y puedes restablecerlas."
              : "100% fictitious legal files. Base documents are protected: they cannot be deleted or modified; your review decisions are saved and can be reset."}
          </p>
          <DemoResetButton lang={lang} />
        </div>
      )}

      {list.length === 0 ? (
        <div className="bento-card p-8 text-center">
          <FileText size={28} className="mx-auto text-gold/60" aria-hidden />
          <p className="mt-3 text-sm text-silver">
            {es ? "Aún no has analizado documentos." : "You have not analysed any documents yet."}
          </p>
          <Link href="/review/new" className="btn-gold mt-4 inline-flex items-center gap-2 text-xs">
            <FilePlus2 size={15} aria-hidden />
            {es ? "Iniciar primera revisión" : "Start first review"}
          </Link>
        </div>
      ) : (
        <StaggerGrid className="space-y-3">
          {list.map((a) => {
            const riskTone =
              a.risk.index >= 65
                ? "border-risk/45 text-risk bg-risk/10"
                : a.risk.index >= 35
                  ? "border-gold/45 text-gold-lum bg-gold/10"
                  : "border-jade/45 text-jade bg-jade/10";
            return (
              <StaggerItem key={a.id}>
                <div
                  className="bento-card flex items-center gap-4 p-4 text-sm"
                  data-testid="doc-item"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/25 bg-obsidian/70 text-gold-lum">
                    <FileText size={18} aria-hidden />
                  </span>

                  <Link href={`/review/${a.id}`} className="group min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium text-ivory group-hover:text-gold-lum">
                        {a.documentName}
                      </p>
                      <ArrowUpRight
                        size={14}
                        className="shrink-0 text-muted opacity-0 transition group-hover:opacity-100 group-hover:text-jade"
                        aria-hidden
                      />
                    </div>
                    <p className="mt-0.5 text-xs text-silver/75">
                      {a.classification.type} · {a.findings.length}{" "}
                      {es ? "hallazgos" : "findings"} ·{" "}
                      <span className="font-mono text-[11px] text-muted">
                        SHA-256 {a.sha256.slice(0, 12)}…
                      </span>
                    </p>
                  </Link>

                  <span
                    className={`hidden shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-xs sm:inline-block ${riskTone}`}
                  >
                    {es ? "riesgo orientativo" : "indicative risk"} {a.risk.index}/100
                  </span>

                  {user.isDemo ? (
                    <span
                      className="flex shrink-0 items-center gap-1 rounded-full border border-jade/35 bg-jade/10 px-2.5 py-1 text-xs text-jade"
                      title={es ? "Dato base protegido" : "Protected base data"}
                    >
                      <Lock size={13} aria-hidden />
                      {es ? "protegido" : "protected"}
                    </span>
                  ) : (
                    <DeleteDocButton id={a.id} />
                  )}
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </div>
  );
}

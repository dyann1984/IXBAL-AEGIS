import { StudioView } from "@/components/StudioView";
import { getLang, requireUser } from "@/lib/auth";
import { isValidId, listAnalysesFor, loadAnalysisFor, loadStateFor } from "@/store";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export default async function Page({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const { id } = await searchParams;
  const list = (await listAnalysesFor(user)).map((a) => ({ id: a.id, name: a.documentName }));
  let current = null;
  if (id && isValidId(id)) {
    const a = await loadAnalysisFor(user, id); // owner-scoped: foreign ids resolve to null
    if (a) {
      const s = await loadStateFor(user, id);
      current = {
        analysis: a,
        decisions: s.decisions,
        versions: s.versions.map((v) => ({ n: v.n, label: v.label, sha256: v.sha256 })),
      };
    }
  }
  return (
    <div className="space-y-4">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
          {es ? "Estación Documental" : "Document Workstation"}
        </p>
        <h1 className="mt-1 font-display text-3xl gold-text">Doc Studio</h1>
        <p className="mt-2 max-w-3xl text-sm text-silver">
          {es
            ? "Estación de trabajo documental: edite, convierta, compare y exporte. Cada cambio sustantivo requiere su aprobación y el original conserva su SHA-256."
            : "Document workstation: edit, convert, compare and export. Every substantive change needs your approval and the original keeps its SHA-256."}
        </p>
      </FadeIn>
      <StudioView analyses={list} current={current} readOnlyDemo={user.isDemo} />
    </div>
  );
}

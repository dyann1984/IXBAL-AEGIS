import { notFound } from "next/navigation";
import { ReviewView } from "@/components/ReviewView";
import { requireUser } from "@/lib/auth";
import { isValidId, loadAnalysisFor, loadStateFor } from "@/store";

export default async function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  if (!isValidId(id)) notFound();
  const a = await loadAnalysisFor(user, id); // owner-scoped lookup: foreign ids → 404 (no IDOR)
  if (!a) notFound();
  const s = await loadStateFor(user, id);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl gold-text">Resultados de revisión</h1>
      <ReviewView analysis={a} initialDecisions={s.decisions} mode="server" />
    </div>
  );
}

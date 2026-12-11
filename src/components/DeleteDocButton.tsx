"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteDocButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      aria-label="Eliminar documento"
      className="p-2 text-silver hover:text-risk"
      onClick={async () => {
        if (!confirm("¿Eliminar este documento y su análisis de forma permanente? No se puede deshacer.")) return;
        const r = await fetch(`/api/review/${id}`, { method: "DELETE" });
        if (r.ok) router.refresh();
      }}
    >
      <Trash2 size={16} />
    </button>
  );
}

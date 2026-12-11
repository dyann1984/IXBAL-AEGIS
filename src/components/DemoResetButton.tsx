"use client";

import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";

export function DemoResetButton({ lang }: { lang: "es" | "en" }) {
  const router = useRouter();
  const es = lang === "es";
  return (
    <button
      className="btn-ghost inline-flex items-center gap-2 text-sm" data-testid="demo-reset"
      onClick={async () => { if ((await fetch("/api/demo/reset", { method: "POST" })).ok) router.refresh(); }}
    >
      <RotateCcw size={14} aria-hidden /> {es ? "Restablecer mis decisiones" : "Reset my decisions"}
    </button>
  );
}
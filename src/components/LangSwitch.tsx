"use client";

import { useTransition } from "react";
import { setLang } from "@/app/actions";
import type { Lang } from "@/lib/i18n";

export function LangSwitch({ lang, label }: { lang: Lang; label: string }) {
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={label} className="flex gap-1 text-xs" aria-busy={pending}>
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => start(() => setLang(l))}
          aria-pressed={lang === l}
          className={`rounded-md px-2 py-1 uppercase ${
            lang === l ? "bg-gold font-semibold text-obsidian" : "text-silver hover:text-warm"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

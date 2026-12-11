import Link from "next/link";
import { Logo } from "./Logo";
import { CornerOrnament } from "./PyramidScene";
import { LangSwitch } from "./LangSwitch";
import { FloatingAssistant } from "./FloatingAssistant";
import { NavLinks } from "./NavLinks";
import { t, type Lang } from "@/lib/i18n";

export function AppShell({
  lang, email, children,
}: { lang: Lang; email: string | null; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gold/20 bg-jade/70 p-4 md:flex">
        <Link href="/dashboard" aria-label="IXBAL AEGIS"><Logo variant="compact" className="mb-6 h-14 w-full" /></Link>
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
          <NavLinks lang={lang} />
        </nav>
        <div className="space-y-3 border-t border-gold/20 pt-3 text-xs text-silver/70">
          <LangSwitch lang={lang} label={t(lang, "language")} />
          <p className="truncate">{email}</p>
        </div>
      </aside>
      <div className="relative flex-1 overflow-hidden">
        <CornerOrnament className="pointer-events-none absolute right-0 top-0 h-28 w-28 rotate-90" />
        <CornerOrnament className="pointer-events-none absolute bottom-0 left-0 h-28 w-28 -rotate-90" />
        <header className="flex items-center justify-between border-b border-gold/15 p-3 md:hidden">
          <Logo variant="compact" className="h-10 w-40" />
          <nav aria-label="Mobile" className="flex gap-1 overflow-x-auto">
            <NavLinks lang={lang} compact />
          </nav>
        </header>
        <main className="relative mx-auto max-w-6xl p-5 md:p-10">{children}</main>
        <p className="px-10 pb-6 text-xs text-silver/50">{t(lang, "disclaimer")}</p>
      </div>
      <FloatingAssistant lang={lang} />
    </div>
  );
}

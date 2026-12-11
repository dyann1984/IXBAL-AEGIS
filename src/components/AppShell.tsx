import Link from "next/link";
import { Logo } from "./Logo";
import { CornerOrnament, ObsidianBackdrop } from "./PyramidScene";
import { LangSwitch } from "./LangSwitch";
import { FloatingAssistant } from "./FloatingAssistant";
import { LogoutButton } from "./LogoutButton";
import { NavLinks } from "./NavLinks";
import { t, type Lang } from "@/lib/i18n";

export function AppShell({
  lang,
  email,
  localMode,
  isDemo,
  children,
}: {
  lang: Lang;
  email: string | null;
  localMode?: boolean;
  isDemo?: boolean;
  children: React.ReactNode;
}) {
  const es = lang === "es";
  return (
    <div className="relative flex min-h-screen bg-obsidian">
      <ObsidianBackdrop />

      {/* Desktop Royal Obsidian Sidebar */}
      <aside className="relative z-20 hidden w-64 shrink-0 flex-col border-r border-gold/20 bg-deep/90 p-4 backdrop-blur-md md:flex">
        <Link
          href="/dashboard"
          aria-label="IXBAL AEGIS"
          className="mb-6 rounded-xl border border-gold/20 bg-obsidian/70 p-2.5 transition hover:border-gold/45"
        >
          <Logo variant="compact" className="h-12 w-full" />
        </Link>

        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1.5">
          <NavLinks lang={lang} />
        </nav>

        <div className="space-y-3 border-t border-gold/20 pt-4 text-xs text-silver">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-muted">{t(lang, "language")}</span>
            <LangSwitch lang={lang} label={t(lang, "language")} />
          </div>
          {email && (
            <div className="rounded-lg border border-gold/20 bg-obsidian/70 px-2.5 py-2">
              <p className="text-[10px] uppercase tracking-wider text-muted">
                {es ? "Sesión activa" : "Active session"}
              </p>
              <p className="truncate font-mono text-[11px] text-ivory">{email}</p>
            </div>
          )}
          <LogoutButton label={es ? "Cerrar sesión" : "Sign out"} />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <CornerOrnament className="pointer-events-none absolute right-0 top-0 h-24 w-24 rotate-90 opacity-65" />
        <CornerOrnament className="pointer-events-none absolute bottom-0 left-0 h-24 w-24 -rotate-90 opacity-50" />

        {/* Mobile / Tablet Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-gold/20 bg-deep/95 px-3 py-2.5 backdrop-blur-md md:hidden">
          <Link href="/dashboard" aria-label="IXBAL AEGIS" className="shrink-0">
            <Logo variant="compact" className="h-9 w-36" />
          </Link>
          <nav aria-label="Mobile" className="flex items-center gap-1 overflow-x-auto py-0.5">
            <NavLinks lang={lang} compact />
          </nav>
          <LangSwitch lang={lang} label={t(lang, "language")} />
        </header>

        {isDemo && (
          <p
            role="status"
            className="border-b border-jade/25 bg-jade/10 px-4 py-1.5 text-center text-xs text-jade"
            data-testid="demo-banner"
          >
            {es
              ? "CUENTA DE DEMOSTRACIÓN · datos 100 % ficticios · solo lectura de los casos base · funciones de IA con límite diario"
              : "DEMO ACCOUNT · 100% fictitious data · base cases are read-only · AI features have a daily limit"}
          </p>
        )}
        {localMode && (
          <p
            role="status"
            className="border-b border-gold/25 bg-gold/10 px-4 py-1.5 text-center text-xs text-gold-lum"
            data-testid="local-banner"
          >
            MODO LOCAL DE DESARROLLO · sin Supabase · los datos se guardan en .aegis-local/ de este equipo
          </p>
        )}

        <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 p-5 pb-20 md:p-8 md:pb-12">
          {children}
        </main>

        <footer className="relative z-10 border-t border-gold/15 px-5 py-4 text-xs text-muted md:px-8">
          {t(lang, "disclaimer")}
        </footer>
      </div>

      {/* Floating Assistant in bottom-right corner */}
      <FloatingAssistant lang={lang} />
    </div>
  );
}

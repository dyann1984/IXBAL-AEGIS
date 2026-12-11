import { ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { PyramidScene, CornerOrnament } from "./PyramidScene";
import { LangSwitch } from "./LangSwitch";
import { AuthForm } from "./AuthForm";
import { getPublicConfig } from "@/lib/env";
import { t, type Lang } from "@/lib/i18n";

export function AuthScreen({ mode, lang }: { mode: "login" | "register"; lang: Lang }) {
  const cfg = getPublicConfig();
  const es = lang === "es";

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-obsidian">
      {/* Full-screen cinematic pyramid backdrop (absolute + inset-0 + object-cover) */}
      <PyramidScene className="pointer-events-none absolute inset-0 z-0" />
      <CornerOrnament className="pointer-events-none absolute left-0 top-0 z-[5] h-20 w-20 opacity-60 md:h-24 md:w-24" />
      <CornerOrnament className="pointer-events-none absolute bottom-0 right-0 z-[5] h-20 w-20 rotate-180 opacity-60 md:h-24 md:w-24" />

      <div className="absolute right-5 top-5 z-20">
        <LangSwitch lang={lang} label={t(lang, "language")} />
      </div>

      <div className="relative z-10 mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-8 px-6 py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:py-0">
        {/* Left: Protagonist Official Logo & Tagline over Pyramid */}
        <section className="hidden flex-col items-center justify-center text-center lg:flex">
          <Logo variant="horizontal" className="w-[min(460px,92%)] drop-shadow-[0_12px_32px_rgba(0,0,0,0.9)]" />
          <p className="mt-3 font-display text-base tracking-[0.26em] text-gold-lum drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {t(lang, "tagline")}
          </p>

          <div className="panel mt-6 max-w-md p-4 text-left">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-jade">
              <ShieldCheck size={14} aria-hidden />
              {es ? "Escudo Documental Multiagente" : "Multi-Agent Document Shield"}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ivory/90">
              {es
                ? "Auditoría preventiva de contratos, cronología forense IXBAL CHRONOS, contraste normativo con HELIOS y control humano obligatorio en cada corrección."
                : "Preventive contract auditing, IXBAL CHRONOS forensic timelines, HELIOS statutory cross-checks, and mandatory human approval on every edit."}
            </p>
          </div>
        </section>

        {/* Right: Dark Translucent Obsidian Auth Card */}
        <section className="flex items-center justify-center">
          <div className="panel w-full max-w-md p-6 sm:p-7">
            <Logo variant="compact" className="mx-auto mb-4 h-14 lg:hidden" />
            <div className="mb-5 text-center lg:text-left">
              <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
                {es ? "Acceso Seguro" : "Secure Access"}
              </p>
              <h1 className="mt-1 font-display text-2xl gold-text">
                {mode === "login" ? t(lang, "login_title") : t(lang, "create_account")}
              </h1>
            </div>

            <AuthForm
              mode={mode}
              lang={lang}
              supabaseUrl={cfg.supabaseUrl}
              supabaseAnonKey={cfg.supabaseAnonKey}
              googleEnabled={cfg.googleEnabled}
              microsoftEnabled={cfg.microsoftEnabled}
            />
            <p className="mt-5 border-t border-gold/15 pt-4 text-[11px] leading-relaxed text-muted">
              {t(lang, "disclaimer")}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

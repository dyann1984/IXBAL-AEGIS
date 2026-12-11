import { ShieldCheck } from "lucide-react";
import { Logo } from "./Logo";
import { PyramidScene } from "./PyramidScene";
import { LangSwitch } from "./LangSwitch";
import { AuthForm } from "./AuthForm";
import { getPublicConfig } from "@/lib/env";
import { t, type Lang } from "@/lib/i18n";

export function AuthScreen({ mode, lang }: { mode: "login" | "register"; lang: Lang }) {
  const cfg = getPublicConfig();
  const es = lang === "es";

  return (
    <div className="relative grid min-h-screen bg-obsidian lg:grid-cols-[1.25fr_1fr]">
      {/* Left: Cinematic Pre-Hispanic Monumental Backdrop */}
      <section className="relative hidden overflow-hidden border-r border-gold/15 lg:block">
        <PyramidScene className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/25 to-obsidian/60" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12">
          <div className="flex flex-col items-center pt-6 text-center">
            <Logo variant="horizontal" className="w-[min(410px,82%)]" />
            <p className="mt-4 font-display text-sm tracking-[0.26em] text-gold-lum">
              {t(lang, "tagline")}
            </p>
          </div>

          <div className="bento-card mx-auto max-w-md p-5 text-left">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-jade">
              <ShieldCheck size={14} aria-hidden />
              {es ? "Escudo Documental Multiagente" : "Multi-Agent Document Shield"}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-silver">
              {es
                ? "Auditoría preventiva de contratos, cronología forense IXBAL CHRONOS, contraste normativo con HELIOS y control humano obligatorio en cada corrección."
                : "Preventive contract auditing, IXBAL CHRONOS forensic timelines, HELIOS statutory cross-checks, and mandatory human approval on every edit."}
            </p>
          </div>
        </div>
      </section>

      {/* Right: Obsidian Glassmorphism Auth Panel */}
      <section className="relative flex items-center justify-center p-6 sm:p-10">
        {/* Subtle mobile backdrop */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-25 lg:hidden">
          <PyramidScene className="h-full w-full" />
        </div>

        <div className="absolute right-6 top-6 z-20">
          <LangSwitch lang={lang} label={t(lang, "language")} />
        </div>

        <div className="panel relative z-10 w-full max-w-md p-7 sm:p-9">
          <Logo variant="compact" className="mx-auto mb-5 h-14 lg:hidden" />
          <div className="mb-6">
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
          <p className="mt-6 border-t border-gold/15 pt-4 text-[11px] leading-relaxed text-muted">
            {t(lang, "disclaimer")}
          </p>
        </div>
      </section>
    </div>
  );
}

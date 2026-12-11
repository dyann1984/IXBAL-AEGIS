import { Logo } from "./Logo";
import { PyramidScene } from "./PyramidScene";
import { LangSwitch } from "./LangSwitch";
import { AuthForm } from "./AuthForm";
import { getPublicConfig } from "@/lib/env";
import { t, type Lang } from "@/lib/i18n";

export function AuthScreen({ mode, lang }: { mode: "login" | "register"; lang: Lang }) {
  const cfg = getPublicConfig();
  return (
    <div className="relative grid min-h-screen lg:grid-cols-[1.2fr_1fr]">
      <section className="relative hidden overflow-hidden lg:block">
        <PyramidScene className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 top-12 flex flex-col items-center px-10 text-center">
          <Logo variant="horizontal" className="w-[min(420px,80%)]" />
          <p className="mt-4 font-display text-lg tracking-widest text-gold-lum">{t(lang, "tagline")}</p>
        </div>
      </section>
      <section className="relative flex items-center justify-center p-6">
        <div className="absolute right-6 top-6"><LangSwitch lang={lang} label={t(lang, "language")} /></div>
        <div className="panel w-full max-w-md p-8">
          <Logo variant="compact" className="mx-auto mb-4 h-14 lg:hidden" />
          <h1 className="mb-6 font-display text-2xl gold-text">
            {mode === "login" ? t(lang, "login_title") : t(lang, "create_account")}
          </h1>
          <AuthForm
            mode={mode}
            lang={lang}
            supabaseUrl={cfg.supabaseUrl}
            supabaseAnonKey={cfg.supabaseAnonKey}
            googleEnabled={cfg.googleEnabled}
            microsoftEnabled={cfg.microsoftEnabled}
          />
          <p className="mt-6 text-xs text-silver/50">{t(lang, "disclaimer")}</p>
        </div>
      </section>
    </div>
  );
}

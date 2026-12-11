import { Settings, Globe, Cpu, ShieldCheck } from "lucide-react";
import { getLang, requireUser } from "@/lib/auth";
import { getPublicConfig } from "@/lib/env";
import { runtimeEnv } from "@/providers/manager";
import { LangSwitch } from "@/components/LangSwitch";
import { t } from "@/lib/i18n";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export default async function SettingsPage() {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const cfg = getPublicConfig();
  const runtime = runtimeEnv();

  return (
    <div className="space-y-6">
      <FadeIn>
        <p className="text-[11px] uppercase tracking-[0.22em] text-jade">
          {es ? "Preferencias y Entorno" : "Preferences & Runtime"}
        </p>
        <h1 className="mt-1 font-display text-3xl gold-text">{t(lang, "nav_settings")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {es
            ? "Configuración activa de idioma, privacidad de modelos de IA y entorno de ejecución."
            : "Active language settings, AI model privacy rules, and runtime environment."}
        </p>
      </FadeIn>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="bento-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Globe size={17} className="text-gold-lum" aria-hidden />
            <h2 className="font-display text-lg text-gold-lum">{t(lang, "language")}</h2>
          </div>
          <p className="mb-4 text-xs text-silver">
            {es
              ? "Cambia el idioma de la interfaz en tiempo real (ES / EN)."
              : "Switch the interface language in real time (ES / EN)."}
          </p>
          <LangSwitch lang={lang} label={t(lang, "language")} />
        </section>

        <section className="bento-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Settings size={17} className="text-gold-lum" aria-hidden />
            <h2 className="font-display text-lg text-gold-lum">
              {es ? "Cuenta activa" : "Active account"}
            </h2>
          </div>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-gold/10 py-1.5">
              <dt className="text-silver">{es ? "Correo" : "Email"}</dt>
              <dd className="font-mono text-ivory">{user.email ?? "—"}</dd>
            </div>
            <div className="flex justify-between border-b border-gold/10 py-1.5">
              <dt className="text-silver">{es ? "Modo" : "Mode"}</dt>
              <dd className="text-jade">
                {user.isDemo ? (es ? "Demo jurado" : "Jury demo") : user.devBypass ? "Local dev" : "Supabase"}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-silver">OAuth</dt>
              <dd className="text-silver">
                {cfg.googleEnabled || cfg.microsoftEnabled
                  ? [cfg.googleEnabled && "Google", cfg.microsoftEnabled && "Microsoft"].filter(Boolean).join(", ")
                  : es ? "Solo correo y contraseña" : "Email & password only"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="bento-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Cpu size={17} className="text-gold-lum" aria-hidden />
            <h2 className="font-display text-lg text-gold-lum">
              {es ? "Política de Modelos de IA" : "AI Model Policy"}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-silver">
            {runtime === "cloud"
              ? es
                ? "Entorno Cloud: ejecución determinista + HELIOS por defecto. Proveedores externos solo con clave en servidor y consentimiento expreso por análisis."
                : "Cloud runtime: deterministic + HELIOS by default. External providers require server-side keys and explicit per-analysis consent."
              : es
                ? "Entorno Local: ejecución determinista + HELIOS, con soporte opcional para Ollama local."
                : "Local runtime: deterministic + HELIOS, with optional local Ollama support."}
          </p>
        </section>

        <section className="bento-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={17} className="text-jade" aria-hidden />
            <h2 className="font-display text-lg text-gold-lum">
              {es ? "Privacidad del Asistente IXBAL" : "IXBAL Assistant Privacy"}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-silver">
            {es
              ? "El asistente flotante nunca envía el texto del documento a proveedores externos; en ausencia de modelo local responde de forma determinista con el índice léxico HELIOS."
              : "The floating assistant never sends document text to external providers; without a local model it responds deterministically via the HELIOS lexical index."}
          </p>
        </section>
      </div>
    </div>
  );
}

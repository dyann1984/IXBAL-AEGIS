import Link from "next/link";
import { ShieldCheck, Sparkles, Scale, Lock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PyramidScene } from "@/components/PyramidScene";
import { LangSwitch } from "@/components/LangSwitch";
import { FadeIn } from "@/components/ui/MotionPrimitives";
import { getLang } from "@/lib/auth";
import { t } from "@/lib/i18n";

export default async function Home() {
  const lang = await getLang();
  const es = lang === "es";

  const pillars = [
    {
      Icon: Scale,
      title: es ? "Verificación Jurídica" : "Legal Verification",
      desc: es
        ? "Contrasta citas legales con fuentes oficiales mediante KIN + HELIOS."
        : "Cross-checks legal citations against official sources via KIN + HELIOS.",
    },
    {
      Icon: Sparkles,
      title: es ? "Enjambre Multiagente" : "Multi-Agent Swarm",
      desc: es
        ? "X-RAY, BALAM, CHRONOS, AH TZ’IB, RED TEAM y AEGIS en paralelo."
        : "X-RAY, BALAM, CHRONOS, AH TZ’IB, RED TEAM and AEGIS in parallel.",
    },
    {
      Icon: Lock,
      title: es ? "Privacidad Soberana" : "Sovereign Privacy",
      desc: es
        ? "Ejecución determinista o local sin exponer documentos sin tu consentimiento."
        : "Deterministic or local-first execution without exposing files without consent.",
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-obsidian">
      <PyramidScene className="pointer-events-none absolute inset-0 h-full w-full opacity-85" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/50 via-obsidian/20 to-obsidian" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <Logo variant="isotype" className="h-8 w-8" />
          <span className="font-display text-sm tracking-[0.25em] text-ivory">IXBAL AEGIS</span>
        </div>
        <LangSwitch lang={lang} label={t(lang, "language")} />
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-80px)] max-w-5xl flex-col items-center justify-center px-6 pb-16 pt-6 text-center">
        <FadeIn className="flex flex-col items-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-deep/80 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-gold-lum backdrop-blur-md">
            <ShieldCheck size={13} className="text-jade" aria-hidden />
            {es ? "Inteligencia Jurídica Preventiva" : "Preventive Legal Intelligence"}
          </span>

          <Logo variant="horizontal" className="w-[min(440px,88vw)]" />
          <p className="mt-4 font-display text-sm tracking-[0.22em] text-gold-lum md:text-base">
            {t(lang, "tagline")}
          </p>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-silver md:text-base">
            {t(lang, "hero_sub")}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="btn-gold inline-flex items-center gap-2">
              <ShieldCheck size={17} aria-hidden />
              {t(lang, "sign_in")}
            </Link>
            <Link href="/demo" className="btn-ghost inline-flex items-center gap-2 border-jade/45 text-jade hover:border-jade">
              {es ? "Explorar Demo en Vivo" : "Explore Live Demo"}
            </Link>
          </div>
        </FadeIn>

        <FadeIn delay={0.12} className="mt-14 grid w-full gap-4 text-left md:grid-cols-3">
          {pillars.map(({ Icon, title, desc }) => (
            <div key={title} className="bento-card p-5">
              <Icon size={18} className="text-gold-lum" aria-hidden />
              <h2 className="mt-3 font-display text-sm tracking-wide text-ivory">{title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-silver">{desc}</p>
            </div>
          ))}
        </FadeIn>

        <p className="mt-10 max-w-md text-xs text-muted">{t(lang, "disclaimer")}</p>
      </main>
    </div>
  );
}

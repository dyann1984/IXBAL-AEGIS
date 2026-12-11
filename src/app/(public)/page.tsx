import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PyramidScene } from "@/components/PyramidScene";
import { LangSwitch } from "@/components/LangSwitch";
import { getLang } from "@/lib/auth";
import { t } from "@/lib/i18n";

export default async function Home() {
  const lang = await getLang();
  return (
    <div className="relative min-h-screen overflow-hidden">
      <PyramidScene className="absolute inset-0 h-full w-full opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-b from-obsidian/40 via-transparent to-obsidian" />
      <div className="absolute right-6 top-6"><LangSwitch lang={lang} label={t(lang, "language")} /></div>
      <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <Logo variant="horizontal" className="w-[min(460px,90%)]" />
        <p className="mt-4 font-display tracking-widest text-gold-lum">{t(lang, "tagline")}</p>
        <p className="mt-6 max-w-xl text-silver">{t(lang, "hero_sub")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="btn-gold">{t(lang, "sign_in")}</Link>
          <Link href="/demo" className="btn-ghost">Demo</Link>
        </div>
        <p className="mt-10 max-w-md text-xs text-silver/60">{t(lang, "disclaimer")}</p>
      </main>
    </div>
  );
}

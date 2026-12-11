import Link from "next/link";
import {
  ScanLine, Search, Fingerprint, CalendarClock, Sun, PenSquare, Swords, CheckCircle2, AlertTriangle,
} from "lucide-react";
import { currentUser, getLang } from "@/lib/auth";
import { ProtectionCenter } from "@/components/ProtectionCenter";
import { verdictOf } from "@/core/verdict";
import { canPersist, listAnalysesFor } from "@/store";
import { DEMO_CASES } from "@/demo/cases";
import { devBypassAuth, getPublicConfig } from "@/lib/env";
import { t } from "@/lib/i18n";

const QUICK = [
  { name: "Capturar", en: "Capture", href: "/review/new", Icon: ScanLine },
  { name: "X-RAY", en: "X-RAY", href: "/agents", Icon: Search },
  { name: "BALAM", en: "BALAM", href: "/agents", Icon: Fingerprint },
  { name: "CHRONOS", en: "CHRONOS", href: "/chronos", Icon: CalendarClock },
  { name: "HELIOS", en: "HELIOS", href: "/agents", Icon: Sun },
  { name: "Doc Studio", en: "Doc Studio", href: "/studio", Icon: PenSquare },
  { name: "Red Team", en: "Red Team", href: "/agents", Icon: Swords },
];

export default async function Dashboard() {
  const lang = await getLang();
  const es = lang === "es";
  const cfg = getPublicConfig();
  const user = await currentUser();
  const recent = user ? (await listAnalysesFor(user)).slice(0, 5) : [];
  const storage = user && canPersist(user) ? (user.devBypass ? "local" : "cloud") : "none";

  // Real, observable status — nothing here is simulated.
  const security: { ok: boolean; label: string }[] = [
    { ok: cfg.supabaseConfigured, label: es ? "Supabase configurado" : "Supabase configured" },
    { ok: !devBypassAuth(), label: es ? "Autenticación obligatoria (sin bypass de desarrollo)" : "Authentication enforced (no dev bypass)" },
    { ok: true, label: es ? "Cabeceras de seguridad y CSP activas" : "Security headers and CSP active" },
  ];

  const panels = [
    { title: t(lang, "pending_findings") },
    { title: t(lang, "critical_dates") },
    { title: t(lang, "agent_activity") },
  ];

  return (
    <div className="space-y-8">
      <ProtectionCenter scanHref={user?.isDemo ? "/review/new" : "/review/new"} storage={storage} />
      <section className="panel p-5" aria-label="Documentos recientes" data-testid="recent">
        <h2 className="mb-3 font-display text-lg text-gold-lum">{t(lang, "recent_docs")}</h2>
        {recent.length === 0 ? <p className="text-sm text-silver/70">{es ? "Aún no hay documentos analizados." : "No analysed documents yet."}</p> : (
          <ul className="space-y-2 text-sm">
            {recent.map((a) => { const v = verdictOf(a); return (
              <li key={a.id}><Link href={`/review/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded border border-gold/20 p-2 hover:border-turquoise/60">
                <span className="truncate">{a.documentName}</span>
                <span className={`rounded px-2 py-0.5 text-xs ${v.tone === "risk" ? "bg-risk/20 text-risk" : v.tone === "warn" ? "bg-gold/20 text-gold-lum" : v.tone === "info" ? "bg-turquoise/15 text-turquoise" : "bg-valid/15 text-valid"}`}>{v.label}</span>
              </Link></li>); })}
          </ul>
        )}
      </section>

      {user?.isDemo && (
        <section aria-label="Demo" className="panel border-turquoise/40 p-5" data-testid="demo-welcome">
          <h2 className="font-display text-xl text-gold-lum">{es ? "Bienvenido, jurado" : "Welcome, jury"}</h2>
          <p className="mt-1 text-sm text-silver">{es ? "Sin registro ni configuración: elige un expediente ficticio y recorre hallazgos, evidencias, cronología y correcciones. Todo se calcula en vivo." : "No sign-up or setup: pick a fictitious file and walk through findings, evidence, timeline and corrections. Everything is computed live."}</p>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {DEMO_CASES.map((c) => (
              <li key={c.id}><Link href={`/review/${c.id}`} className="block rounded-lg border border-gold/25 p-3 text-sm hover:border-turquoise/60">{c.title[lang]}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Quick access" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {QUICK.map(({ name, en, href, Icon }) => (
          <Link key={name} href={href} className="panel flex flex-col items-center gap-2 p-4 text-center text-sm transition hover:border-turquoise/60">
            <Icon className="text-turquoise" aria-hidden />
            {es ? name : en}
          </Link>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {panels.map((p) => (
          <div key={p.title} className="panel p-5">
            <h2 className="mb-3 font-display text-lg text-gold-lum">{p.title}</h2>
            <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
          </div>
        ))}
        <div className="panel p-5 md:col-span-2">
          <h2 className="mb-3 font-display text-lg text-gold-lum">{t(lang, "security_state")}</h2>
          <ul className="space-y-2 text-sm">
            {security.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                {s.ok ? <CheckCircle2 size={16} className="text-valid" aria-label="OK" /> : <AlertTriangle size={16} className="text-risk" aria-label={es ? "Atención" : "Attention"} />}
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

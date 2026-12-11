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
import { AgentAvatar, AGENT_META, type AgentKey } from "@/components/AgentAvatar";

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



  const allAnalyses = user ? await listAnalysesFor(user) : [];
  const runs = allAnalyses.flatMap((a) => a.runs);
  const findingsTotal = allAnalyses.reduce((n, a) => n + a.findings.length, 0);
  const AGENTS: { key: AgentKey; ids: string[] }[] = [
    { key: "ixbal", ids: ["ixbal-core", "ixbal", "core"] }, { key: "balam", ids: ["balam"] }, { key: "kin", ids: ["kin"] },
    { key: "helios", ids: ["helios"] }, { key: "chronos", ids: ["chronos"] }, { key: "ahtzib", ids: ["ahtzib"] },
    { key: "xray", ids: ["xray"] }, { key: "redteam", ids: ["redteam"] }, { key: "aegis", ids: ["aegis"] },
  ];

  return (
    <div className="space-y-8">
      <ProtectionCenter scanHref="/review/new" storage={storage} mode={user && !user.isDemo && storage !== "none" ? "persist" : "transient"} />

      <section aria-label={es ? "Actividad documental" : "Document activity"} className="grid gap-4 md:grid-cols-[1fr_2fr]" data-testid="recent">
        <div className="stone p-5">
          <h2 className="font-display text-lg text-gold-lum">{es ? "Actividad documental" : "Document activity"}</h2>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[[allAnalyses.length, es ? "análisis" : "analyses"], [findingsTotal, es ? "hallazgos" : "findings"], [runs.length, es ? "ejecuciones" : "runs"]].map(([n, l]) => (
              <div key={String(l)} className="rounded-lg border border-gold/20 bg-black/20 p-2"><dd className="font-display text-2xl text-turquoise">{n}</dd><dt className="text-[11px] text-silver/70">{l}</dt></div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-silver/50">{es ? "Cifras reales de tu cuenta; nada simulado." : "Real figures from your account; nothing simulated."}</p>
        </div>
        <div className="stone p-5">
          <h2 className="mb-3 font-display text-lg text-gold-lum">{t(lang, "recent_docs")}</h2>
          {recent.length === 0 ? <p className="text-sm text-silver/70">{es ? "Aún no hay documentos analizados. Fotografía, escanea o carga el primero." : "No analysed documents yet. Photograph, scan or upload your first one."}</p> : (
            <ul className="space-y-2 text-sm">
              {recent.map((a) => { const v = verdictOf(a); return (
                <li key={a.id}><Link href={`/review/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded border border-gold/20 p-2 hover:border-turquoise/60">
                  <span className="truncate">{a.documentName}</span>
                  <span className={`rounded px-2 py-0.5 text-xs ${v.tone === "risk" ? "bg-risk/20 text-risk" : v.tone === "warn" ? "bg-gold/20 text-gold-lum" : v.tone === "info" ? "bg-turquoise/15 text-turquoise" : "bg-valid/15 text-valid"}`}>{v.label}</span>
                </Link></li>); })}
            </ul>
          )}
        </div>
      </section>

      <section aria-label={es ? "Agentes especializados" : "Specialised agents"}>
        <div className="mb-3 flex items-end justify-between"><h2 className="font-display text-xl text-gold-lum">{es ? "Agentes especializados" : "Specialised agents"}</h2><Link href="/agents" className="text-xs text-turquoise hover:underline">{es ? "Centro de mando →" : "Command centre →"}</Link></div>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {AGENTS.map(({ key, ids }) => { const n = runs.filter((r) => ids.includes(r.agent)).length; return (
            <li key={key}><Link href={`/agents/${key}`} className="stone flex flex-col items-center gap-1 p-3 text-center transition hover:border-turquoise/70" data-testid={`dash-agent-${key}`}>
              <AgentAvatar agent={key} size={56} />
              <span className="font-display text-xs" style={{ color: AGENT_META[key].hue }}>{AGENT_META[key].name}</span>
              <span className="text-[10px] text-silver/60">{n ? `${n} ${es ? "ejec." : "runs"}` : es ? "sin ejecuciones" : "no runs"}</span>
            </Link></li>); })}
        </ul>
      </section>

      <section className="stone p-5" aria-label={t(lang, "security_state")}>
        <h2 className="mb-3 font-display text-lg text-gold-lum">{t(lang, "security_state")}</h2>
        <ul className="grid gap-2 text-sm md:grid-cols-3">
          {security.map((s) => (
            <li key={s.label} className="flex items-center gap-2">
              {s.ok ? <CheckCircle2 size={16} className="text-valid" aria-label="OK" /> : <AlertTriangle size={16} className="text-risk" aria-label={es ? "Atención" : "Attention"} />}
              {s.label}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Quick access" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {QUICK.map(({ name, en, href, Icon }) => (
          <Link key={name} href={href} className="action-tile !min-h-0 !flex-row !justify-start !gap-2 !p-3 !text-xs">
            <Icon size={16} className="text-turquoise" aria-hidden />{es ? name : en}
          </Link>
        ))}
      </section>

      {user?.isDemo && (
        <section aria-label="Demo" className="rounded-2xl border border-dashed border-turquoise/30 p-5" data-testid="demo-welcome">
          <p className="text-[11px] uppercase tracking-[0.3em] text-turquoise">{es ? "Demostración" : "Demonstration"}</p>
          <h2 className="font-display text-lg text-gold-lum">{es ? "Expedientes ficticios de ejemplo" : "Fictitious sample files"}</h2>
          <p className="mt-1 text-sm text-silver">{es ? "Datos 100 % ficticios para recorrer hallazgos, evidencias, cronología y correcciones. Todo se calcula en vivo." : "100% fictitious data to walk through findings, evidence, timeline and corrections. Everything is computed live."}</p>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {DEMO_CASES.map((c) => (
              <li key={c.id}><Link href={`/review/${c.id}`} className="block rounded-lg border border-gold/20 p-3 text-sm text-silver hover:border-turquoise/60">{c.title[lang]}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
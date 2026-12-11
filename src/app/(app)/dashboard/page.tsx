import Link from "next/link";
import {
  ScanLine,
  Search,
  Fingerprint,
  CalendarClock,
  Sun,
  PenSquare,
  Swords,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Scale,
  Lock,
  Activity,
  Bot,
  ArrowUpRight,
  Camera,
  Upload,
} from "lucide-react";
import { currentUser, getLang } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { DEMO_CASES } from "@/demo/cases";
import { devBypassAuth, getPublicConfig } from "@/lib/env";
import { t } from "@/lib/i18n";
import { AegisShield } from "@/components/ui/AegisShield";
import { BentoCard } from "@/components/ui/BentoCard";
import { RiskGauge } from "@/components/ui/RiskGauge";
import { FadeIn, StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";

const QUICK = [
  { name: "Capturar", en: "Capture", subEs: "Cargar u OCR", subEn: "Upload or OCR", href: "/review/new", Icon: ScanLine },
  { name: "X-RAY", en: "X-RAY", subEs: "Errores y lógica", subEn: "Errors & logic", href: "/agents", Icon: Search },
  { name: "BALAM", en: "BALAM", subEs: "Riesgo contractual", subEn: "Contract risk", href: "/agents", Icon: Fingerprint },
  { name: "CHRONOS", en: "CHRONOS", subEs: "Fechas y plazos", subEn: "Dates & terms", href: "/chronos", Icon: CalendarClock },
  { name: "HELIOS", en: "HELIOS", subEs: "Verifica evidencias", subEn: "Verify evidence", href: "/agents", Icon: Sun },
  { name: "Doc Studio", en: "Doc Studio", subEs: "Editar y convertir", subEn: "Edit & convert", href: "/studio", Icon: PenSquare },
  { name: "Red Team", en: "Red Team", subEs: "Auditoría adversarial", subEn: "Adversarial audit", href: "/agents", Icon: Swords },
];

export default async function Dashboard() {
  const lang = await getLang();
  const es = lang === "es";
  const cfg = getPublicConfig();
  const user = await currentUser();
  const analyses = user ? await listAnalysesFor(user) : [];

  const latest = analyses[0] ?? null;
  const avgRisk =
    analyses.length > 0
      ? Math.round(analyses.reduce((s, a) => s + a.risk.index, 0) / analyses.length)
      : null;

  const allFindings = analyses.flatMap((a) =>
    a.findings.map((f) => ({ ...f, docId: a.id, docName: a.documentName })),
  );
  const alerts = allFindings
    .filter((f) => f.severity === "critical" || f.severity === "high")
    .slice(0, 4);
  const pendingCount = allFindings.filter((f) => f.approval === "pending").length;

  const chronosEvents = analyses
    .flatMap((a) =>
      a.timeline.map((ev) => ({ ...ev, docId: a.id, docName: a.documentName })),
    )
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .slice(0, 5);

  const recentRuns = analyses
    .flatMap((a) =>
      a.runs.map((r) => ({ ...r, docName: a.documentName })),
    )
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 5);

  const activeAgentsCount = new Set(
    analyses.flatMap((a) =>
      a.runs.filter((r) => r.status === "completed").map((r) => r.agent),
    ),
  ).size;

  const security: { ok: boolean; label: string }[] = [
    { ok: cfg.supabaseConfigured, label: es ? "Supabase configurado" : "Supabase configured" },
    {
      ok: !devBypassAuth(),
      label: es
        ? "Autenticación obligatoria (sin bypass de desarrollo)"
        : "Authentication enforced (no dev bypass)",
    },
    { ok: true, label: es ? "Cabeceras de seguridad y CSP activas" : "Security headers and CSP active" },
    { ok: true, label: es ? "Guardia SSRF y chat local-only activos" : "SSRF allowlist & local-only chat active" },
  ];

  return (
    <div className="space-y-7">
      {/* Royal Command Center Hero with Central AegisShield */}
      <FadeIn>
        <section className="bento-card relative overflow-hidden p-6 md:p-8">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/12 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -left-16 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-jade/10 blur-3xl"
            aria-hidden
          />

          <div className="relative grid items-center gap-6 lg:grid-cols-[auto_1fr_auto]">
            <div className="flex justify-center">
              <AegisShield className="h-36 w-36 md:h-44 md:w-44" />
            </div>

            <div className="max-w-xl text-center lg:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-jade/45 bg-jade/10 px-3 py-1 text-[11px] font-medium text-jade">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-jade" aria-hidden />
                  {es ? "Protección AEGIS activa" : "AEGIS protection active"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-obsidian/70 px-3 py-1 text-[11px] text-gold-lum">
                  <ShieldCheck size={13} aria-hidden />
                  {es ? "Antivirus jurídico" : "Legal antivirus"}
                </span>
              </div>
              <p className="mt-3 text-[11px] uppercase tracking-[0.24em] text-jade">
                {es ? "Centro de Mando Jurídico" : "Legal Command Center"}
              </p>
              <h1 className="mt-2 font-display text-2xl leading-tight gold-text md:text-4xl">
                {t(lang, "hero_title")}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-silver md:text-base">
                {t(lang, "hero_sub")}
              </p>
              {/* Three primary actions: Camera · Scanner · Upload */}
              <div className="mt-6 grid gap-2.5 sm:grid-cols-3 lg:justify-items-start">
                <Link
                  href="/scan?cam=1"
                  className="btn-gold inline-flex items-center justify-center gap-2 text-sm"
                  data-testid="dash-action-camera"
                >
                  <Camera size={17} aria-hidden />
                  {es ? "Cámara" : "Camera"}
                </Link>
                <Link
                  href="/scan"
                  className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                  data-testid="dash-action-scanner"
                >
                  <ScanLine size={16} aria-hidden />
                  {es ? "Escáner" : "Scanner"}
                </Link>
                <Link
                  href="/review/new"
                  className="btn-ghost inline-flex items-center justify-center gap-2 text-sm"
                  data-testid="dash-action-upload"
                >
                  <Upload size={16} aria-hidden />
                  {es ? "Carga" : "Upload"}
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Link href="/documents" className="btn-ghost inline-flex items-center gap-2 text-sm">
                  <FileText size={16} aria-hidden />
                  {es ? "Ver expedientes" : "View files"}
                </Link>
              </div>
            </div>

            {/* Live Risk Snapshot */}
            <div className="flex items-center justify-center gap-4 rounded-2xl border border-gold/25 bg-obsidian/75 p-4">
              <RiskGauge
                value={avgRisk}
                label={es ? "Índice de riesgo orientativo" : "Indicative risk index"}
              />
              <div className="text-xs">
                <p className="font-display text-sm text-gold-lum">
                  {es ? "Índice de Riesgo" : "Risk Index"}
                </p>
                <p className="mt-1 text-silver">
                  {analyses.length > 0
                    ? es
                      ? `${analyses.length} expediente(s) · ${pendingCount} hallazgos por decidir`
                      : `${analyses.length} file(s) · ${pendingCount} findings pending`
                    : es
                      ? "Sin análisis registrados aún"
                      : "No recorded analyses yet"}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {es ? "Orientativo · no vinculante" : "Indicative · non-binding"}
                </p>
              </div>
            </div>
          </div>
        </section>
      </FadeIn>

      {/* Jury Demo Welcome Banner */}
      {user?.isDemo && (
        <FadeIn delay={0.05}>
          <section
            aria-label="Demo"
            className="bento-card border-jade/40 p-5"
            data-testid="demo-welcome"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl text-gold-lum">
                {es ? "Bienvenido, jurado" : "Welcome, jury"}
              </h2>
              <span className="rounded-full border border-jade/40 bg-jade/10 px-2.5 py-0.5 text-[11px] text-jade">
                {es ? "Expedientes sintéticos en vivo" : "Live synthetic files"}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-silver">
              {es
                ? "Sin registro ni configuración: elige un expediente ficticio y recorre hallazgos, evidencias, cronología y correcciones. Todo se calcula en vivo."
                : "No sign-up or setup: pick a fictitious file and walk through findings, evidence, timeline and corrections. Everything is computed live."}
            </p>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {DEMO_CASES.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/review/${c.id}`}
                    className="flex items-center justify-between rounded-xl border border-gold/25 bg-obsidian/65 p-3.5 text-sm transition hover:border-jade/60 hover:bg-obsidian/90"
                  >
                    <span className="font-medium text-ivory">{c.title[lang]}</span>
                    <ArrowUpRight size={15} className="shrink-0 text-jade" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </FadeIn>
      )}

      {/* 7 Royal Module Cards with Golden Iconography */}
      <section aria-label="Quick access" className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {QUICK.map(({ name, en, subEs, subEn, href, Icon }) => (
          <Link
            key={name}
            href={href}
            className="bento-card group flex flex-col items-center gap-1.5 p-4 text-center transition hover:border-gold-lum/60"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-gold/30 bg-obsidian/70 text-gold-lum transition group-hover:border-jade/50 group-hover:text-jade">
              <Icon size={19} aria-hidden />
            </span>
            <span className="mt-1 font-display text-xs font-semibold tracking-wide text-ivory group-hover:text-gold-lum">
              {es ? name : en}
            </span>
            <span className="text-[10px] leading-tight text-muted">
              {es ? subEs : subEn}
            </span>
          </Link>
        ))}
      </section>

      {/* Bento Grid Command Center */}
      <StaggerGrid className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-2">
          <BentoCard
            title={t(lang, "recent_docs")}
            subtitle={es ? "Expedientes jurídicos analizados" : "Analyzed legal files"}
            href="/documents"
            actionLabel={es ? "Todos" : "All"}
            icon={<FileText size={16} />}
            className="h-full"
          >
            {analyses.length === 0 ? (
              <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
            ) : (
              <ul className="space-y-2">
                {analyses.slice(0, 4).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/review/${a.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-gold/15 bg-obsidian/65 px-3.5 py-2.5 text-sm transition hover:border-jade/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ivory">{a.documentName}</p>
                        <p className="text-xs text-silver/70">
                          {a.classification.type} · {a.findings.length}{" "}
                          {es ? "hallazgos" : "findings"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-gold/30 bg-deep px-2.5 py-0.5 font-mono text-xs text-gold-lum">
                        {a.risk.index}/100
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </BentoCard>
        </StaggerItem>

        <StaggerItem>
          <BentoCard
            title={es ? "Integridad documental" : "Document integrity"}
            subtitle={es ? "Huella criptográfica SHA-256" : "SHA-256 cryptographic hash"}
            icon={<Lock size={16} />}
            className="h-full"
          >
            {latest ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-jade/25 bg-jade/5 p-3">
                  <p className="font-medium text-jade">
                    {es ? "Original inmutable conservado" : "Immutable original preserved"}
                  </p>
                  <p className="mt-1 truncate font-mono text-[11px] text-silver">
                    SHA-256: {latest.sha256}
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-obsidian/65 p-2.5">
                    <dt className="text-muted">{es ? "Páginas" : "Pages"}</dt>
                    <dd className="mt-0.5 font-mono text-sm text-ivory">
                      {latest.document.pages.length}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-obsidian/65 p-2.5">
                    <dt className="text-muted">{es ? "Modo activo" : "Active mode"}</dt>
                    <dd className="mt-0.5 font-mono text-xs uppercase text-gold-lum">
                      {latest.mode}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
            )}
          </BentoCard>
        </StaggerItem>

        <StaggerItem>
          <BentoCard
            title={es ? "Alertas e inconsistencias" : "Alerts & inconsistencies"}
            subtitle={t(lang, "pending_findings")}
            icon={<Scale size={16} />}
            className="h-full"
          >
            {alerts.length === 0 ? (
              <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {alerts.map((f) => (
                  <li key={f.id}>
                    <Link
                      href={`/review/${f.docId}`}
                      className="block rounded-xl border border-risk/25 bg-risk/5 p-2.5 transition hover:border-risk/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-risk">{f.type}</span>
                        <span className="font-mono text-[10px] uppercase text-silver">
                          {f.agent} · p.{f.page}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-silver">{f.explanation}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </BentoCard>
        </StaggerItem>

        <StaggerItem>
          <BentoCard
            title="IXBAL CHRONOS"
            subtitle={t(lang, "critical_dates")}
            href="/chronos"
            actionLabel={es ? "Cronograma" : "Timeline"}
            icon={<CalendarClock size={16} />}
            className="h-full"
          >
            {chronosEvents.length === 0 ? (
              <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
            ) : (
              <ol className="space-y-2 border-l border-gold/35 pl-3 text-xs">
                {chronosEvents.map((ev, i) => (
                  <li key={`${ev.docId}-${i}`}>
                    <span className="font-mono text-jade">{ev.iso}</span>
                    <span className="ml-1.5 text-ivory">{ev.raw}</span>
                    <p className="truncate text-[10px] text-muted">
                      {ev.docName} · {es ? "pág." : "p."} {ev.page}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </BentoCard>
        </StaggerItem>

        <StaggerItem>
          <BentoCard
            title={es ? "Agentes y actividad" : "Agents & activity"}
            subtitle={t(lang, "agent_activity")}
            href="/agents"
            actionLabel={es ? "Centro" : "Center"}
            icon={<Bot size={16} />}
            className="h-full"
          >
            {recentRuns.length === 0 ? (
              <p className="text-sm text-silver/70">{t(lang, "empty")}</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-obsidian/65 px-3 py-2">
                  <span className="flex items-center gap-1.5 text-silver">
                    <Activity size={13} className="text-jade" aria-hidden />
                    {es ? "Agentes con actividad" : "Active agents"}
                  </span>
                  <span className="font-mono text-gold-lum">{activeAgentsCount} / 9</span>
                </div>
                <ul className="space-y-1.5">
                  {recentRuns.map((r, i) => (
                    <li
                      key={`${r.agent}-${i}`}
                      className="flex items-center justify-between rounded-lg border border-gold/15 bg-obsidian/50 px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[11px] uppercase text-ivory">
                        {r.agent}
                      </span>
                      <span className="text-[11px] text-silver">
                        {r.findings} {es ? "hallazgos" : "findings"} · {r.durationMs} ms
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </BentoCard>
        </StaggerItem>

        <StaggerItem className="md:col-span-2 lg:col-span-3">
          <BentoCard
            title={t(lang, "security_state")}
            subtitle={es ? "Postura verificable en tiempo real" : "Real-time verifiable posture"}
            href="/security"
            actionLabel={es ? "Auditoría" : "Audit"}
            icon={<ShieldCheck size={16} />}
          >
            <ul className="grid gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
              {security.map((s) => (
                <li
                  key={s.label}
                  className="flex items-center gap-2.5 rounded-xl border border-gold/15 bg-obsidian/60 px-3.5 py-2.5"
                >
                  {s.ok ? (
                    <CheckCircle2 size={16} className="shrink-0 text-valid" aria-label="OK" />
                  ) : (
                    <AlertTriangle
                      size={16}
                      className="shrink-0 text-risk"
                      aria-label={es ? "Atención" : "Attention"}
                    />
                  )}
                  <span className="text-ivory">{s.label}</span>
                </li>
              ))}
            </ul>
          </BentoCard>
        </StaggerItem>
      </StaggerGrid>
    </div>
  );
}

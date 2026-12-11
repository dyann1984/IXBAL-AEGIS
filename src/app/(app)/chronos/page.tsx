import Link from "next/link";
import { CalendarClock, Download } from "lucide-react";
import { getLang, requireUser } from "@/lib/auth";
import { listAnalysesFor } from "@/store";
import { FadeIn } from "@/components/ui/MotionPrimitives";

const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const ROLE_ES: Record<string, string> = {
  execution: "celebración",
  signing: "firma",
  notification: "notificación",
  start: "inicio",
  delivery: "entrega",
  payment: "pago",
  hearing: "audiencia",
  deadline: "vencimiento",
  resolution: "resolución",
  "term-start": "inicio de vigencia",
  "term-end": "fin de vigencia",
  mention: "mención",
};

/** Calendar + timeline of every date CHRONOS extracted. Document dates are NOT verified legal deadlines: all are shown as provisional. */
export default async function Page({ searchParams }: { searchParams: Promise<{ doc?: string; m?: string }> }) {
  const user = await requireUser();
  const lang = await getLang();
  const es = lang === "es";
  const { doc, m } = await searchParams;
  const all = await listAnalysesFor(user);
  const analyses = doc ? all.filter((a) => a.id === doc) : all;
  const events = analyses
    .flatMap((a) => a.timeline.map((e) => ({ ...e, docId: a.id, docName: a.documentName })))
    .sort((x, y) => x.iso.localeCompare(y.iso));
  const today = new Date().toISOString().slice(0, 10);

  const monthKey = /^\d{4}-\d{2}$/.test(m ?? "") ? m! : (events[0]?.iso.slice(0, 7) ?? today.slice(0, 7));
  const [yy, mm] = monthKey.split("-").map(Number);
  const first = new Date(Date.UTC(yy, mm - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const shift = (d: number) => {
    const t = new Date(Date.UTC(yy, mm - 1 + d, 1));
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const q = (mo: string) => `/chronos?${doc ? `doc=${doc}&` : ""}m=${mo}`;
  const byDay = new Map<string, typeof events>();
  for (const e of events) if (e.iso.startsWith(monthKey)) byDay.set(e.iso, [...(byDay.get(e.iso) ?? []), e]);
  const icsHref = `/api/chronos/ics${doc ? `?doc=${doc}` : ""}`;
  const overdue = events.filter((e) => e.iso < today && ["deadline", "hearing"].includes(e.role));
  const upcoming = events.filter(
    (e) =>
      e.iso >= today &&
      e.iso <= new Date(new Date(today + "T00:00:00Z").getTime() + 30 * 864e5).toISOString().slice(0, 10),
  );

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-jade">IXBAL CHRONOS</p>
            <h1 className="mt-1 font-display text-3xl gold-text">{es ? "Cronograma" : "Timeline"}</h1>
          </div>
          <a href={icsHref} className="btn-gold inline-flex items-center gap-2 text-xs" data-testid="ics-download">
            <Download size={14} aria-hidden />
            {es ? "Exportar calendario (.ics)" : "Export calendar (.ics)"}
          </a>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-silver">
          {es
            ? "Fechas extraídas de cada documento por CHRONOS. Son fechas DOCUMENTALES (lecturas del texto), no plazos jurídicos verificados: todo vencimiento es PROVISIONAL hasta que una persona lo confirme con fundamento."
            : "Dates extracted from each document by CHRONOS. They are DOCUMENT dates (readings of the text), not verified legal deadlines: every due date is PROVISIONAL until a person confirms it with legal grounds."}
        </p>
      </FadeIn>

      <div className="flex flex-wrap gap-2 text-xs" data-testid="doc-filter">
        <Link
          href="/chronos"
          className={`rounded-full border px-3 py-1 transition ${
            !doc ? "border-jade bg-jade/10 text-jade" : "border-gold/25 text-silver hover:border-gold/50"
          }`}
        >
          {es ? "Todos los documentos" : "All documents"}
        </Link>
        {all.map((a) => (
          <Link
            key={a.id}
            href={`/chronos?doc=${a.id}`}
            className={`rounded-full border px-3 py-1 transition ${
              doc === a.id ? "border-jade bg-jade/10 text-jade" : "border-gold/25 text-silver hover:border-gold/50"
            }`}
          >
            {a.documentName}
          </Link>
        ))}
      </div>

      {(overdue.length > 0 || upcoming.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2" data-testid="alerts">
          {overdue.length > 0 && (
            <div className="bento-card border-risk/45 bg-risk/5 p-3.5 text-sm text-risk">
              ⚠ {overdue.length}{" "}
              {es ? "fecha(s) de vencimiento/audiencia ya pasaron (provisional)" : "due/hearing date(s) already passed (provisional)"}
            </div>
          )}
          {upcoming.length > 0 && (
            <div className="bento-card border-gold/45 bg-gold/5 p-3.5 text-sm text-gold-lum">
              ⏳ {upcoming.length}{" "}
              {es ? "fecha(s) en los próximos 30 días (provisional)" : "date(s) in the next 30 days (provisional)"}
            </div>
          )}
        </div>
      )}

      <section className="bento-card p-5" data-testid="calendar">
        <div className="mb-4 flex items-center gap-3">
          <Link href={q(shift(-1))} className="btn-ghost px-2.5 py-1 text-sm" aria-label="Mes anterior">
            ‹
          </Link>
          <h2 className="font-display text-lg capitalize text-gold-lum">
            {MONTHS_ES[mm - 1]} {yy}
          </h2>
          <Link href={q(shift(1))} className="btn-ghost px-2.5 py-1 text-sm" aria-label="Mes siguiente">
            ›
          </Link>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-muted">
          {["L", "M", "X", "J", "V", "S", "D"].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: lead }, (_, i) => (
            <div key={`l${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const iso = `${monthKey}-${String(i + 1).padStart(2, "0")}`;
            const ev = byDay.get(iso) ?? [];
            return (
              <div
                key={iso}
                className={`min-h-14 rounded-xl border p-1.5 text-left text-[11px] transition ${
                  ev.length ? "border-jade/55 bg-jade/10" : "border-gold/10 bg-obsidian/45"
                } ${iso === today ? "ring-1 ring-gold" : ""}`}
                data-testid={ev.length ? "cal-event-day" : undefined}
              >
                <span className="font-mono text-muted">{i + 1}</span>
                {ev.slice(0, 2).map((e, k) => (
                  <div key={k} className="truncate text-jade" title={`${e.docName}: ${e.raw}`}>
                    {ROLE_ES[e.role] ?? e.role}
                  </div>
                ))}
                {ev.length > 2 && <div className="text-muted">+{ev.length - 2}</div>}
              </div>
            );
          })}
        </div>
      </section>

      {analyses.length === 0 && (
        <div className="bento-card p-8 text-center">
          <CalendarClock size={28} className="mx-auto text-gold/60" aria-hidden />
          <p className="mt-3 text-sm text-silver/75">{es ? "Sin documentos analizados." : "No analysed documents."}</p>
        </div>
      )}

      {analyses.map((a) => {
        const evs = [...a.timeline].sort((x, y) => x.iso.localeCompare(y.iso));
        const chrono = a.findings.filter((f) => f.agent === "chronos");
        return (
          <section key={a.id} className="bento-card p-5" data-testid="timeline">
            <h2 className="font-display text-lg text-gold-lum">
              <Link href={`/review/${a.id}`} className="hover:underline">
                {a.documentName}
              </Link>
            </h2>
            {evs.length === 0 ? (
              <p className="mt-2 text-sm text-silver/70">{es ? "No se detectaron fechas." : "No dates detected."}</p>
            ) : (
              <ol className="mt-3 space-y-2 border-l border-gold/30 pl-4 text-sm">
                {evs.map((e, i) => (
                  <li key={i}>
                    <span className="font-mono text-xs text-jade">{e.iso}</span> · {e.raw} ·{" "}
                    <span className="text-gold-lum">{ROLE_ES[e.role] ?? e.role}</span>{" "}
                    <span className="rounded border border-gold/25 px-1.5 py-0.5 text-[10px] text-silver/75">
                      {es ? "documental · provisional" : "document · provisional"}
                    </span>{" "}
                    <span className="text-xs text-muted">
                      ({es ? "pág." : "p."} {e.page})
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {chrono.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl border border-risk/30 bg-risk/5 p-3 text-xs text-risk">
                {chrono.map((f) => (
                  <li key={f.id}>⚠ {f.explanation}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

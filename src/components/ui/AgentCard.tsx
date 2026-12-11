import type { AgentRun } from "@/core/types";
import type { Lang } from "@/lib/i18n";

export type AgentSpec = {
  id: string;
  name: string;
  role: { es: string; en: string };
  specialty: { es: string; en: string };
  hue: string;
};

export function AgentCard({
  spec,
  runs,
  lang,
}: {
  spec: AgentSpec;
  runs: AgentRun[];
  lang: Lang;
}) {
  const es = lang === "es";
  const mine = runs.filter((r) => r.agent === spec.id);
  const done = mine.filter((r) => r.status === "completed");
  const errors = mine.filter((r) => ["failed", "timeout", "cancelled"].includes(r.status));
  const last = mine.map((r) => r.startedAt).sort().at(-1);
  const avg = done.length
    ? Math.round(done.reduce((s, r) => s + r.durationMs, 0) / done.length)
    : null;
  const totalFindings = mine.reduce((s, r) => s + r.findings, 0);
  const methods = Array.from(new Set(mine.map((r) => r.method)));

  const statusLabel =
    mine.length === 0
      ? es
        ? "Sin ejecuciones registradas"
        : "No recorded runs"
      : errors.length > 0 && done.length === 0
        ? es
          ? "Con errores observados"
          : "Errors observed"
        : es
          ? "Activo en ejecuciones previas"
          : "Active in prior runs";

  const statusDot =
    mine.length === 0
      ? "bg-muted"
      : errors.length > 0 && done.length === 0
        ? "bg-risk"
        : "bg-jade";

  return (
    <article
      className="bento-card flex flex-col justify-between p-5 text-sm"
      data-testid={`agent-${spec.id}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border bg-obsidian/70 font-display text-xs font-semibold tracking-wider shadow-inner"
              style={{ borderColor: `${spec.hue}66`, color: spec.hue }}
              aria-hidden
            >
              {spec.name.slice(0, 2)}
            </span>
            <div>
              <h2 className="font-display text-base tracking-wide text-gold-lum">
                {spec.name}
              </h2>
              <p className="text-[11px] uppercase tracking-wider text-jade">
                {spec.specialty[lang]}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-obsidian/60 px-2.5 py-0.5 text-[11px] text-silver">
            <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} aria-hidden />
            {methods.length > 0
              ? methods.join(" + ")
              : es
                ? "en espera"
                : "standby"}
          </span>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-silver">
          {spec.role[lang]}
        </p>
      </div>

      <div className="mt-4 border-t border-gold/15 pt-3">
        <p className="mb-2 text-[11px] text-muted">{statusLabel}</p>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-obsidian/45 px-2.5 py-1.5">
            <dt className="text-muted">{es ? "Completadas" : "Completed"}</dt>
            <dd className="font-mono font-medium text-ivory">{done.length}</dd>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-obsidian/45 px-2.5 py-1.5">
            <dt className="text-muted">{es ? "Hallazgos" : "Findings"}</dt>
            <dd className="font-mono font-medium text-gold-lum">{totalFindings}</dd>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-obsidian/45 px-2.5 py-1.5">
            <dt className="text-muted">{es ? "Latencia" : "Avg time"}</dt>
            <dd className="font-mono text-ivory">{avg === null ? "—" : `${avg} ms`}</dd>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-obsidian/45 px-2.5 py-1.5">
            <dt className="text-muted">{es ? "Errores" : "Errors"}</dt>
            <dd className={`font-mono ${errors.length > 0 ? "text-risk" : "text-ivory"}`}>
              {errors.length}
            </dd>
          </div>
        </dl>
        <p className="mt-2 truncate font-mono text-[10px] text-muted">
          {es ? "Última actividad:" : "Last run:"}{" "}
          {last ? new Date(last).toLocaleString(es ? "es-MX" : "en-US") : "—"}
        </p>
      </div>
    </article>
  );
}

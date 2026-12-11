"use client";

import { useMemo, useRef, useState } from "react";
import { Check, X, Download, FileDiff, ShieldAlert, ShieldCheck, FileText } from "lucide-react";
import { applyCorrections, type DecisionMap } from "@/core/corrections";
import { buildReport } from "@/core/report";
import type { Analysis, Finding } from "@/core/types";
import { RiskGauge } from "@/components/ui/RiskGauge";

type Props = { analysis: Analysis; initialDecisions: DecisionMap; mode: "server" | "demo" };
type SevFilter = Finding["severity"];
type StFilter = "verified" | "pending";

const SEV_ES: Record<SevFilter, string> = { critical: "Crítico", high: "Alto", medium: "Medio", low: "Bajo" };
const SEV_CLASS: Record<SevFilter, string> = {
  critical: "bg-risk/20 text-risk border-risk/55",
  high: "bg-risk/12 text-risk border-risk/40",
  medium: "bg-gold/15 text-gold-lum border-gold/40",
  low: "bg-silver/10 text-silver border-silver/30",
};
const VER_ES: Record<Finding["verification"], string> = {
  VERIFIED: "Verificado",
  NEEDS_REVIEW: "Requiere revisión",
  UNSUPPORTED: "Sin respaldo",
  CONFLICT: "Conflicto",
  REJECTED: "Rechazado por Red Team",
};
const AGENT_NAME: Record<string, string> = {
  "ixbal-core": "IXBAL CORE",
  xray: "X-RAY",
  kin: "KIN",
  balam: "BALAM",
  chronos: "CHRONOS",
  ahtzib: "AH TZ’IB",
  helios: "HELIOS",
  redteam: "RED TEAM",
  aegis: "AEGIS",
};

const REF_ES: Record<string, string> = {
  "confirmed-nonexistent": "Inexistente confirmada",
  "not-found": "No encontrada (no prueba inexistencia)",
  pending: "Pendiente de verificación",
  "possibly-inapplicable": "Existe, posiblemente inaplicable",
  supported: "Existe y respaldada",
};
const CAT_ES: Record<string, string> = {
  "verifiable-fact": "Hecho verificable",
  "risk-indicator": "Indicador de riesgo",
  hypothesis: "Hipótesis",
  "insufficient-info": "Información insuficiente",
};

function download(name: string, text: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReviewView({ analysis, initialDecisions, mode }: Props) {
  const [decisions, setDecisions] = useState<DecisionMap>(initialDecisions);
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [sev, setSev] = useState<SevFilter[]>([]);
  const [st, setSt] = useState<StFilter[]>([]);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [corrected, setCorrected] = useState<{
    text: string;
    applied: ReturnType<typeof applyCorrections>["applied"];
    skipped: { findingId: string; reason: string }[];
    version?: number;
  } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const textRef = useRef<HTMLDivElement>(null);

  const isPending = (f: Finding) => f.verification !== "VERIFIED" || f.requiresHumanReview;
  const visible = useMemo(
    () =>
      analysis.findings.filter(
        (f) =>
          (!sev.length || sev.includes(f.severity)) &&
          (!st.length || st.some((s) => (s === "verified" ? !isPending(f) : isPending(f)))),
      ),
    [analysis.findings, sev, st],
  );
  const sel = analysis.findings.find((f) => f.id === selected) ?? null;
  const pageObj = analysis.document.pages.find((p) => p.number === page) ?? analysis.document.pages[0];

  function select(f: Finding) {
    setSelected(f.id);
    setPage(f.page);
    requestAnimationFrame(() => {
      const el =
        textRef.current?.querySelector<HTMLElement>(`[data-fid="${CSS.escape(f.id)}"]`) ??
        textRef.current?.querySelector<HTMLElement>(`[data-start="${f.start}"]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  async function decide(f: Finding, approval: "accepted" | "rejected" | "pending") {
    const editedText = edit[f.id];
    const prev = decisions;
    const next = { ...decisions };
    if (approval === "pending") delete next[f.id];
    else next[f.id] = { approval, editedText };
    setDecisions(next);
    setErr(null);
    if (mode === "server") {
      const r = await fetch(`/api/review/${analysis.id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ findingId: f.id, approval, editedText }),
      });
      if (!r.ok) {
        setDecisions(prev);
        setErr("No se pudo guardar la decisión.");
      }
    }
  }

  async function generate() {
    setErr(null);
    if (mode === "demo") {
      const r = applyCorrections(analysis, decisions);
      setCorrected({ text: r.text, applied: r.applied, skipped: r.skipped });
      return;
    }
    const r = await fetch(`/api/review/${analysis.id}`, { method: "POST" });
    if (!r.ok) return setErr("No se pudo generar la versión corregida.");
    const j = await r.json();
    setCorrected({ text: j.text, applied: j.applied, skipped: j.skipped, version: j.version });
  }

  function report() {
    if (mode === "demo")
      return download("reporte-demo.md", buildReport(analysis, decisions), "text/markdown;charset=utf-8");
    const a = document.createElement("a");
    a.href = `/api/review/${analysis.id}`;
    a.download = `reporte-${analysis.id.slice(0, 8)}.md`;
    a.click();
  }

  // Build highlighted text segments for the current page (non-overlapping marks).
  const segments = useMemo(() => {
    const text = pageObj?.text ?? "";
    const marks = analysis.findings
      .filter((f) => f.page === pageObj?.number && f.verification !== "REJECTED")
      .sort((a, b) => a.start - b.start);
    const out: { text: string; f?: Finding }[] = [];
    let pos = 0;
    for (const f of marks) {
      if (f.start < pos) continue;
      if (f.start > pos) out.push({ text: text.slice(pos, f.start) });
      out.push({ text: text.slice(f.start, f.end), f });
      pos = f.end;
    }
    out.push({ text: text.slice(pos) });
    return out;
  }, [analysis.findings, pageObj]);

  const counts = analysis.risk.breakdown;
  const pending = analysis.findings.filter((f) => !decisions[f.id]).length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.12fr_1fr]">
      {/* LEFT: extracted original text with highlights */}
      <section className="bento-card flex max-h-[82vh] flex-col overflow-hidden" aria-label="Documento">
        <header className="flex flex-wrap items-center gap-2 border-b border-gold/20 bg-deep/80 px-4 py-3">
          <FileText size={16} className="text-jade" aria-hidden />
          <h2 className="mr-auto truncate font-display text-sm font-semibold text-ivory">
            {analysis.documentName}
          </h2>
          {analysis.document.pages.length > 1 && (
            <div role="tablist" aria-label="Páginas" className="flex gap-1">
              {analysis.document.pages.map((p) => (
                <button
                  key={p.number}
                  type="button"
                  role="tab"
                  aria-selected={p.number === page}
                  onClick={() => setPage(p.number)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs transition ${
                    p.number === page
                      ? "bg-gold font-semibold text-obsidian"
                      : "text-silver hover:bg-white/10"
                  }`}
                >
                  {p.number}
                </button>
              ))}
            </div>
          )}
        </header>

        <p className="border-b border-gold/10 bg-obsidian/60 px-4 py-2 font-mono text-[11px] text-silver/70">
          Texto extraído del original (el archivo original se conserva intacto) · SHA-256{" "}
          {analysis.sha256.slice(0, 16)}…{pageObj?.ocr && " · OCR"}
        </p>

        {analysis.document.warnings.map((w) => (
          <p
            key={w}
            role="alert"
            className="border-b border-gold/15 bg-gold/10 px-4 py-2 text-xs text-gold-lum"
          >
            {w}
          </p>
        ))}

        <div
          ref={textRef}
          className="flex-1 overflow-auto whitespace-pre-wrap p-5 font-sans text-sm leading-relaxed text-ivory/95"
          data-testid="doc-text"
        >
          {segments.map((s, i) =>
            s.f ? (
              <mark
                key={i}
                data-fid={s.f.id}
                data-start={s.f.start}
                onClick={() => select(s.f!)}
                className={`cursor-pointer rounded px-0.5 text-ivory transition ${
                  SEV_CLASS[s.f.severity]
                } border-b-2 ${selected === s.f.id ? "ring-2 ring-jade" : ""}`}
              >
                {s.text}
              </mark>
            ) : (
              <span key={i}>{s.text}</span>
            ),
          )}
        </div>
      </section>

      {/* RIGHT: status, findings, detail */}
      <section className="space-y-4" aria-label="Resultados">
        <div className="bento-card grid grid-cols-[auto_1fr] items-center gap-4 p-4">
          <RiskGauge
            value={analysis.risk.index}
            label={`Índice orientativo de riesgo ${analysis.risk.index} de 100`}
          />
          <div className="text-sm">
            <p className="font-display text-base font-semibold text-gold-lum">
              {analysis.classification.type}
            </p>
            <p className="text-xs text-silver/85">{analysis.classification.jurisdiction}</p>
            <p className="mt-1.5 text-xs text-silver/75">
              {analysis.findings.length} hallazgos · {counts.critical} críticos · {counts.high} altos ·{" "}
              {counts.medium} medios · {counts.low} bajos · {pending} sin decidir
            </p>
            <details className="mt-1.5 text-xs text-muted">
              <summary className="cursor-pointer hover:text-silver">Metodología del índice</summary>
              <p className="mt-1 leading-relaxed text-silver/80">{analysis.risk.methodology}</p>
            </details>
          </div>
        </div>

        <div className="bento-card p-3.5 text-xs" data-testid="mode-badge">
          <p className="font-semibold text-gold-lum">
            Modo activo:{" "}
            {analysis.mode === "deterministic"
              ? "DETERMINISTA (sin modelo generativo)"
              : analysis.mode === "local-private"
                ? "LOCAL PRIVADO (reglas + modelo local)"
                : "HÍBRIDO (reglas + proveedor externo autorizado)"}
          </p>
          {analysis.ai?.requestedMode && analysis.ai.requestedMode !== "deterministic" && (
            <p className="mt-1 text-silver/85">
              Solicitado: {analysis.ai.requestedMode}.{" "}
              {analysis.ai.provider
                ? `Modelo usado: ${analysis.ai.provider} · ${analysis.ai.model} (${analysis.ai.calls} llamadas; ${analysis.ai.hallucinatedLocationsDropped} ubicaciones inventadas descartadas).`
                : "No se ejecutó ningún modelo."}
              {analysis.ai.fallbackReason && (
                <span className="text-gold-lum"> Aviso: {analysis.ai.fallbackReason}</span>
              )}
            </p>
          )}
          {analysis.ai?.helios && (
            <p className="mt-1 text-silver/85">
              HELIOS consultó fuentes oficiales (Cámara de Diputados).
              {analysis.ai.heliosError && (
                <span className="text-gold-lum"> Error de fuente: {analysis.ai.heliosError}</span>
              )}
            </p>
          )}
        </div>

        {analysis.references && analysis.references.length > 0 && (
          <div className="bento-card p-3.5 text-xs" data-testid="references">
            <p className="mb-2 font-display text-sm text-gold-lum">
              Referencias legales verificadas por KIN + HELIOS
            </p>
            <ul className="space-y-2">
              {analysis.references.map((r, i) => (
                <li key={i} className="rounded-lg border border-gold/15 bg-obsidian/55 p-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[11px] ${
                      r.status === "supported"
                        ? "border-valid/50 text-valid"
                        : r.status === "confirmed-nonexistent"
                          ? "border-risk/60 text-risk"
                          : "border-gold/40 text-gold-lum"
                    }`}
                  >
                    {REF_ES[r.status]}
                  </span>{" "}
                  <span className="font-medium text-ivory">
                    Art. {r.article} · {r.law}
                  </span>
                  <p className="mt-1 text-silver/75">{r.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="bento-card p-3.5">
          <p className="mb-2 text-xs text-silver/75">
            Agentes participantes (estado real de la ejecución · {analysis.totalMs} ms)
          </p>
          <ul className="flex flex-wrap gap-1.5 text-xs" data-testid="agent-runs">
            {analysis.runs.map((r) => (
              <li
                key={r.agent}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                  r.status === "completed"
                    ? "border-valid/45 bg-valid/10 text-valid"
                    : r.status === "skipped"
                      ? "border-silver/25 text-silver/60"
                      : "border-risk/45 bg-risk/10 text-risk"
                }`}
                title={r.error ?? `${r.durationMs} ms`}
              >
                {AGENT_NAME[r.agent]} · {r.status} · {r.findings}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs" role="group" aria-label="Filtros">
          {(["critical", "high", "medium", "low"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sev.includes(s)}
              onClick={() => setSev((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))}
              className={`rounded-full border px-3 py-1 transition ${
                sev.includes(s)
                  ? "border-gold bg-gold font-semibold text-obsidian"
                  : "border-gold/30 text-silver hover:border-gold/55"
              }`}
            >
              {SEV_ES[s]}
            </button>
          ))}
          {(["verified", "pending"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={st.includes(s)}
              onClick={() => setSt((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))}
              className={`rounded-full border px-3 py-1 transition ${
                st.includes(s)
                  ? "border-jade bg-jade font-semibold text-obsidian"
                  : "border-jade/30 text-silver hover:border-jade/55"
              }`}
            >
              {s === "verified" ? "Verificado" : "Pendiente de revisión"}
            </button>
          ))}
        </div>

        <ul className="max-h-[34vh] space-y-2 overflow-auto pr-1" data-testid="finding-list">
          {visible.length === 0 && (
            <li className="bento-card p-4 text-sm text-silver/70">Sin hallazgos para este filtro.</li>
          )}
          {visible.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => select(f)}
                aria-current={selected === f.id}
                data-testid="finding-item"
                className={`bento-card w-full p-3.5 text-left text-sm transition ${
                  selected === f.id ? "border-jade bg-jade/5" : ""
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`rounded border px-1.5 py-0.5 text-[11px] ${SEV_CLASS[f.severity]}`}>
                    {SEV_ES[f.severity]}
                  </span>
                  <span className="font-medium text-ivory">{f.type}</span>
                  <span className="ml-auto font-mono text-[11px] text-muted">
                    {AGENT_NAME[f.agent]} · p.{f.page}
                  </span>
                </span>
                <span className="mt-1.5 flex items-center gap-1.5 text-xs text-silver/80">
                  {isPending(f) ? (
                    <ShieldAlert size={13} className="text-gold-lum" aria-hidden />
                  ) : (
                    <ShieldCheck size={13} className="text-valid" aria-hidden />
                  )}
                  {VER_ES[f.verification]} ·{" "}
                  {decisions[f.id]
                    ? decisions[f.id].approval === "accepted"
                      ? "aceptado"
                      : "rechazado"
                    : "sin decidir"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {sel && (
          <article className="bento-card space-y-3 border-gold/35 p-4 text-sm" data-testid="finding-detail" aria-live="polite">
            <ol className="flex flex-wrap gap-1 text-[10px] uppercase tracking-wide text-muted">
              {["Original", "Error", "Evidencia", "Corrección", "Validación humana"].map((s, i) => (
                <li key={s} className="after:ml-1 after:content-['→'] last:after:content-['']">
                  {i + 1}. {s}
                </li>
              ))}
            </ol>
            <p>
              <span className="text-muted">Fragmento original: </span>
              <q className="text-ivory">{sel.excerpt}</q>
            </p>
            <p className="flex flex-wrap gap-1.5">
              <span className="rounded border border-jade/40 bg-jade/10 px-2 py-0.5 text-[11px] text-jade" data-testid="category">
                {CAT_ES[sel.category]}
              </span>
              {sel.referenceStatus && (
                <span className="rounded border border-gold/40 bg-gold/10 px-2 py-0.5 text-[11px] text-gold-lum">
                  {REF_ES[sel.referenceStatus]}
                </span>
              )}
            </p>
            <p className="text-silver">{sel.explanation}</p>
            {sel.dissent && (
              <p className="rounded-xl border border-risk/40 bg-risk/10 p-2.5 text-xs text-risk" data-testid="dissent">
                Posición discrepante conservada — {sel.dissent}
              </p>
            )}
            <p className="text-xs text-muted">
              Método: {sel.method === "deterministic" ? "regla determinista (sin IA)" : "modelo de IA"} ·
              Incertidumbre: {sel.uncertainty} — {sel.uncertaintyNote}
            </p>
            <div>
              <p className="mb-1 text-xs font-medium text-silver">Evidencias</p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-silver/90">
                {sel.evidence.map((e, i) => (
                  <li key={i}>
                    {e.kind === "document-text" ? "Texto del documento" : "Fuente oficial"} ({e.status}): «
                    {e.excerpt.slice(0, 260)}
                    {e.excerpt.length > 260 ? "…" : ""}» — {e.location}
                    {e.kind === "official-source" && (
                      <span className="mt-0.5 block text-muted">
                        {e.title} · {e.authority} · art. {e.article} · publicada {e.publishedOn ?? "s/d"} ·
                        consultada {e.retrievedAt?.slice(0, 10)} · {e.vigencia} ·{" "}
                        <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-jade underline">
                          fuente
                        </a>{" "}
                        · hash {e.contentSha256?.slice(0, 10)}…
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {sel.type === "legal-citation" && !analysis.references && (
                <p className="mt-1.5 text-xs text-gold-lum">
                  No se consultaron fuentes oficiales en este modo: la cita requiere verificación humana.
                </p>
              )}
            </div>
            {sel.redTeamNote && <p className="text-xs text-jade">Red Team: {sel.redTeamNote}</p>}
            {sel.correction ? (
              <div className="rounded-xl border border-gold/30 bg-obsidian/60 p-3.5">
                <p className="text-xs text-silver/75">
                  Corrección propuesta{" "}
                  {sel.correction.substantive
                    ? "(sustantiva: requiere su aprobación expresa)"
                    : "(no sustantiva)"}
                </p>
                <p className="mt-1.5 text-sm">
                  <del className="text-risk">{sel.correction.original}</del> →{" "}
                  <ins className="text-valid no-underline">{edit[sel.id] ?? sel.correction.proposed}</ins>
                </p>
                <label className="mt-2.5 block text-xs text-silver/80">
                  Editar propuesta
                  <input
                    className="field mt-1 text-xs"
                    value={edit[sel.id] ?? ""}
                    placeholder={sel.correction.proposed}
                    onChange={(e) => setEdit((v) => ({ ...v, [sel.id]: e.target.value }))}
                    data-testid="edit-input"
                  />
                </label>
                <p className="mt-1.5 text-xs text-muted">{sel.correction.rationale}</p>
                {sel.correction.placeholder && (
                  <p className="mt-1 text-xs text-gold-lum">
                    Es un marcador: escriba el valor correcto antes de aceptar; de lo contrario no se aplicará.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted">
                Sin corrección automática: requiere decisión humana sobre el contenido.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-gold flex items-center gap-1.5 text-xs"
                onClick={() => decide(sel, "accepted")}
                data-testid="accept"
              >
                <Check size={15} />
                Aceptar
              </button>
              <button
                type="button"
                className="btn-ghost flex items-center gap-1.5 text-xs"
                onClick={() => decide(sel, "rejected")}
                data-testid="reject"
              >
                <X size={15} />
                Rechazar
              </button>
              {decisions[sel.id] && (
                <button
                  type="button"
                  className="btn-ghost text-xs"
                  onClick={() => decide(sel, "pending")}
                >
                  Deshacer
                </button>
              )}
            </div>
          </article>
        )}

        {err && (
          <p role="alert" className="rounded-xl border border-risk/45 bg-risk/10 px-3 py-2 text-sm text-risk">
            {err}
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className="btn-gold flex items-center gap-1.5 text-xs"
            onClick={generate}
            data-testid="generate"
          >
            <FileDiff size={15} />
            Generar versión corregida
          </button>
          <button
            type="button"
            className="btn-ghost flex items-center gap-1.5 text-xs"
            onClick={report}
            data-testid="report"
          >
            <Download size={15} />
            Descargar reporte
          </button>
        </div>

        {corrected && (
          <div className="bento-card space-y-2.5 p-4 text-sm" data-testid="corrected">
            <p className="font-display font-semibold text-gold-lum">
              Comparación original → corregida {corrected.version ? `(v${corrected.version})` : ""}
            </p>
            {corrected.applied.length === 0 && (
              <p className="text-xs text-silver/70">
                No hay correcciones aceptadas aplicables. El original permanece intacto.
              </p>
            )}
            <ul className="space-y-1.5 text-xs">
              {corrected.applied.map((c) => (
                <li key={c.findingId} className="rounded-lg bg-obsidian/55 px-2.5 py-1.5">
                  <span className="font-mono text-muted">p.{c.page}:</span>{" "}
                  <del className="text-risk">{c.from}</del> →{" "}
                  <ins className="text-valid no-underline">{c.to}</ins>
                  {c.edited && " (editada)"}
                </li>
              ))}
            </ul>
            {corrected.skipped.map((s) => (
              <p key={s.findingId} className="text-xs text-gold-lum">
                Omitida {s.findingId}: {s.reason}
              </p>
            ))}
            <button
              type="button"
              className="btn-ghost text-xs"
              onClick={() => download("documento-corregido.txt", corrected.text)}
            >
              Descargar versión corregida (.txt)
            </button>
            <p className="text-[11px] text-muted">
              La versión corregida es un archivo nuevo; el documento original no se modifica.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

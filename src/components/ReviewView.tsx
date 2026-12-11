"use client";

import { useMemo, useRef, useState } from "react";
import { Check, X, Download, FileDiff, ShieldAlert, ShieldCheck, FileText } from "lucide-react";
import { applyCorrections, type DecisionMap } from "@/core/corrections";
import { buildReport } from "@/core/report";
import type { Analysis, Finding } from "@/core/types";
import { AegisShield } from "./AegisShield";
import { AgentAvatar, type AgentKey } from "./AgentAvatar";

type Props = { analysis: Analysis; initialDecisions: DecisionMap; mode: "server" | "demo" };
type SevFilter = Finding["severity"];
type StFilter = "verified" | "pending";

const SEV_ES: Record<SevFilter, string> = { critical: "Crítico", high: "Alto", medium: "Medio", low: "Bajo" };
const SEV_CLASS: Record<SevFilter, string> = {
  critical: "bg-risk/25 text-risk border-risk/60",
  high: "bg-risk/15 text-risk border-risk/40",
  medium: "bg-gold/15 text-gold-lum border-gold/40",
  low: "bg-silver/10 text-silver border-silver/30",
};
const VER_ES: Record<Finding["verification"], string> = {
  VERIFIED: "Verificado", NEEDS_REVIEW: "Requiere revisión", UNSUPPORTED: "Sin respaldo", CONFLICT: "Conflicto", REJECTED: "Rechazado por Red Team",
};
const AGENT_NAME: Record<string, string> = {
  "ixbal-core": "IXBAL CORE", xray: "X-RAY", kin: "KIN", balam: "BALAM", chronos: "CHRONOS", ahtzib: "AH TZ’IB", helios: "HELIOS", redteam: "RED TEAM", aegis: "AEGIS",
};

const SEV_BAR: Record<SevFilter, string> = { critical: "#E85D65", high: "#F2A65A", medium: "#D4AF37", low: "#8D959B" };
const toKey = (a: string): AgentKey | null => (a === "ixbal-core" ? "ixbal" : (["xray","kin","balam","chronos","ahtzib","helios","redteam","aegis"].includes(a) ? (a as AgentKey) : null));

const REF_ES: Record<string, string> = {
  "confirmed-nonexistent": "Inexistente confirmada", "not-found": "No encontrada (no prueba inexistencia)", pending: "Pendiente de verificación",
  "possibly-inapplicable": "Existe, posiblemente inaplicable", supported: "Existe y respaldada",
};
const CAT_ES: Record<string, string> = { "verifiable-fact": "Hecho verificable", "risk-indicator": "Indicador de riesgo", hypothesis: "Hipótesis", "insufficient-info": "Información insuficiente" };

function download(name: string, text: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

import { verdictOf } from "@/core/verdict";

export function ReviewView({ analysis, initialDecisions, mode }: Props) {
  const [decisions, setDecisions] = useState<DecisionMap>(initialDecisions);
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [sev, setSev] = useState<SevFilter[]>([]);
  const [st, setSt] = useState<StFilter[]>([]);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [corrected, setCorrected] = useState<{ text: string; applied: ReturnType<typeof applyCorrections>["applied"]; skipped: { findingId: string; reason: string }[]; version?: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const textRef = useRef<HTMLDivElement>(null);

  const isPending = (f: Finding) => f.verification !== "VERIFIED" || f.requiresHumanReview;
  const visible = useMemo(
    () => analysis.findings.filter((f) => (!sev.length || sev.includes(f.severity)) && (!st.length || st.some((s) => (s === "verified" ? !isPending(f) : isPending(f)))) ),
    [analysis.findings, sev, st],
  );
  const verdict = verdictOf({ findings: analysis.findings.map((f) => ({ ...f, approval: decisions[f.id]?.approval ?? f.approval })), references: analysis.references });
  const sel = analysis.findings.find((f) => f.id === selected) ?? null;
  const pageObj = analysis.document.pages.find((p) => p.number === page) ?? analysis.document.pages[0];

  function select(f: Finding) {
    setSelected(f.id);
    setPage(f.page);
    requestAnimationFrame(() => {
      const el = textRef.current?.querySelector<HTMLElement>(`[data-fid="${CSS.escape(f.id)}"]`) ??
        textRef.current?.querySelector<HTMLElement>(`[data-start="${f.start}"]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  async function decide(f: Finding, approval: "accepted" | "rejected" | "pending") {
    const editedText = edit[f.id];
    const prev = decisions;
    const next = { ...decisions };
    if (approval === "pending") delete next[f.id]; else next[f.id] = { approval, editedText };
    setDecisions(next);
    setErr(null);
    if (mode === "server") {
      const r = await fetch(`/api/review/${analysis.id}/decision`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ findingId: f.id, approval, editedText }),
      });
      if (!r.ok) { setDecisions(prev); setErr("No se pudo guardar la decisión."); }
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

  async function downloadCorrected() {
    setErr(null);
    let text: string;
    if (mode === "demo") { const r = applyCorrections(analysis, decisions); setCorrected({ text: r.text, applied: r.applied, skipped: r.skipped }); text = r.text; }
    else {
      const r = await fetch(`/api/review/${analysis.id}`, { method: "POST" });
      if (!r.ok) return setErr("No se pudo generar la versión corregida.");
      const j = await r.json(); setCorrected({ text: j.text, applied: j.applied, skipped: j.skipped, version: j.version }); text = j.text;
    }
    download("documento-corregido.txt", text);
  }
  const goErrors = () => { const f = visible[0] ?? analysis.findings[0]; if (f) select(f); document.querySelector('[data-testid="finding-list"]')?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const goEvidence = () => { const f = analysis.findings.find((x) => x.evidence.length > 0) ?? analysis.findings[0]; if (f) select(f); setTimeout(() => document.querySelector('[data-testid="finding-detail"]')?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); };

  function report() {
    if (mode === "demo") return download("reporte-demo.md", buildReport(analysis, decisions), "text/markdown;charset=utf-8");
    // Download via an anchor (file response), not a page navigation.
    const a = document.createElement("a");
    a.href = `/api/review/${analysis.id}`;
    a.download = `reporte-${analysis.id.slice(0, 8)}.md`;
    a.click();
  }

  // Build highlighted text segments for the current page (non-overlapping marks).
  const segments = useMemo(() => {
    const text = pageObj?.text ?? "";
    const marks = analysis.findings.filter((f) => f.page === pageObj?.number && f.verification !== "REJECTED").sort((a, b) => a.start - b.start);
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
    <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
      {/* LEFT: extracted original text with highlights */}
      <section className="stone flex max-h-[84vh] flex-col overflow-hidden lg:sticky lg:top-4" aria-label="Documento">
        <header className="flex flex-wrap items-center gap-2 border-b border-gold/20 p-3">
          <FileText size={16} className="text-turquoise" aria-hidden />
          <h2 className="mr-auto truncate text-sm font-semibold">{analysis.documentName}</h2>
          {analysis.document.pages.length > 1 && (
            <div role="tablist" aria-label="Páginas" className="flex gap-1">
              {analysis.document.pages.map((p) => (
                <button key={p.number} role="tab" aria-selected={p.number === page} onClick={() => setPage(p.number)}
                  className={`rounded px-2 py-1 text-xs ${p.number === page ? "bg-gold text-obsidian" : "text-silver hover:bg-white/10"}`}>
                  {p.number}
                </button>
              ))}
            </div>
          )}
        </header>
        <p className="border-b border-gold/10 px-3 py-2 text-[11px] text-silver/60">
          Texto extraído del original (el archivo original se conserva intacto) · SHA-256 {analysis.sha256.slice(0, 16)}…
          {pageObj?.ocr && " · OCR"}
        </p>
        {analysis.document.warnings.map((w) => (
          <p key={w} role="alert" className="border-b border-gold/10 bg-gold/10 px-3 py-2 text-xs text-gold-lum">{w}</p>
        ))}
        <div ref={textRef} className="flex-1 overflow-auto whitespace-pre-wrap p-4 font-sans text-sm leading-relaxed" data-testid="doc-text">
          {segments.map((s, i) =>
            s.f ? (
              <mark key={i} data-fid={s.f.id} data-start={s.f.start} onClick={() => select(s.f!)}
                className={`cursor-pointer rounded px-0.5 text-warm shadow-[0_0_10px_-2px_currentColor] ${SEV_CLASS[s.f.severity]} border-b-2 ${selected === s.f.id ? "ring-2 ring-turquoise" : ""}`}>
                {s.text}
              </mark>
            ) : <span key={i}>{s.text}</span>,
          )}
        </div>
      </section>

      {/* RIGHT: status, findings, detail */}
      <section className="space-y-4" aria-label="Resultados">
        <div className={`stone flex flex-wrap items-center gap-4 p-4 shadow-[0_0_50px_-20px_rgba(0,217,208,.5)] ${verdict.tone === "risk" ? "border-risk/60" : verdict.tone === "ok" ? "border-valid/50" : "border-gold/40"}`} data-testid="verdict">
          <AegisShield busy={false} state={verdict.tone === "risk" ? "warn" : verdict.tone === "ok" ? "ok" : "idle"} className="h-28 w-28 shrink-0" />
          <div className="min-w-0 flex-1"><p className="font-display text-xl text-gold-lum" data-testid="verdict-label">{verdict.label}</p><p className="text-xs text-silver">{verdict.note}</p></div>
          <div className="flex flex-wrap gap-2 text-xs">
            <button className="btn-gold px-3 py-2" onClick={goErrors} data-testid="v-errors">VER ERRORES</button>
            <button className="btn-ghost px-3 py-2" onClick={goEvidence} data-testid="v-evidence">VER EVIDENCIAS</button>
            <button className="btn-gold px-3 py-2" onClick={generate} data-testid="v-correct">CORREGIR DOCUMENTO</button>
            <button className="btn-gold px-3 py-2" onClick={downloadCorrected} data-testid="v-download">DESCARGAR DOCUMENTO CORREGIDO</button>
            {mode === "server" && <a className="btn-ghost px-3 py-2" href={`/studio?id=${analysis.id}`} data-testid="v-studio">ABRIR EN DOC STUDIO (PDF/DOCX)</a>}
          </div>
        </div>
        <div className="stone grid grid-cols-[auto_1fr] gap-4 p-4">
          <div className="relative h-28 w-28" role="img" aria-label={`Índice orientativo de riesgo ${analysis.risk.index} de 100`}>
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden><circle cx="60" cy="60" r="50" fill="rgba(0,16,18,.6)" stroke="rgba(212,175,55,.2)" strokeWidth="9" /><circle cx="60" cy="60" r="50" fill="none" stroke={analysis.risk.index >= 60 ? "#E85D65" : analysis.risk.index >= 30 ? "#D4AF37" : "#35C88A"} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(analysis.risk.index / 100) * 314} 314`} /></svg>
            <div className="absolute inset-0 grid place-items-center text-center"><div><p className="font-display text-3xl gold-text">{analysis.risk.index}</p><p className="text-[10px] text-silver/70">/100 orientativo</p></div></div>
          </div>
          <div className="text-sm">
            <p className="font-semibold">{analysis.classification.type}</p>
            <p className="text-silver/80">{analysis.classification.jurisdiction}</p>
            <p className="mt-1 text-xs text-silver/70">
              {analysis.findings.length} hallazgos · {counts.critical} críticos · {counts.high} altos · {counts.medium} medios · {counts.low} bajos · {pending} sin decidir
            </p>
            <details className="mt-1 text-xs text-silver/60"><summary className="cursor-pointer">Metodología del índice</summary>{analysis.risk.methodology}</details>
            <div className="mt-2 space-y-1" aria-label="Hallazgos por severidad">{(["critical", "high", "medium", "low"] as const).map((k) => <div key={k} className="flex items-center gap-2 text-[11px]"><span className="w-12 text-silver/70">{SEV_ES[k]}</span><span className="h-1.5 flex-1 overflow-hidden rounded bg-white/10"><span className="block h-full rounded" style={{ width: `${analysis.findings.length ? (counts[k] / analysis.findings.length) * 100 : 0}%`, background: SEV_BAR[k] }} /></span><span className="w-5 text-right text-silver">{counts[k]}</span></div>)}</div>
          </div>
        </div>

        <div className="stone px-5 py-4 text-xs" data-testid="mode-badge">
          <p className="font-semibold text-gold-lum">
            Modo activo: {analysis.mode === "deterministic" ? "DETERMINISTA (sin modelo generativo)" : analysis.mode === "local-private" ? "LOCAL PRIVADO (reglas + modelo local)" : "HÍBRIDO (reglas + proveedor externo autorizado)"}
          </p>
          {analysis.ai?.requestedMode && analysis.ai.requestedMode !== "deterministic" && (
            <p className="mt-1 text-silver/80">
              Solicitado: {analysis.ai.requestedMode}. {analysis.ai.provider ? `Modelo usado: ${analysis.ai.provider} · ${analysis.ai.model} (${analysis.ai.calls} llamadas; ${analysis.ai.hallucinatedLocationsDropped} ubicaciones inventadas descartadas).` : "No se ejecutó ningún modelo."}
              {analysis.ai.fallbackReason && <span className="text-gold-lum"> Aviso: {analysis.ai.fallbackReason}</span>}
            </p>
          )}
          {analysis.ai?.helios && <p className="mt-1 text-silver/80">HELIOS consultó fuentes oficiales (Cámara de Diputados).{analysis.ai.heliosError && <span className="text-gold-lum"> Error de fuente: {analysis.ai.heliosError}</span>}</p>}
        </div>

        {analysis.references && analysis.references.length > 0 && (
          <div className="stone px-5 py-4 text-xs" data-testid="references">
            <p className="mb-2 font-semibold text-gold-lum">Referencias legales verificadas por KIN + HELIOS</p>
            <ul className="space-y-1.5">
              {analysis.references.map((r, i) => (
                <li key={i}><span className={`rounded border px-1.5 ${r.status === "supported" ? "border-valid/50 text-valid" : r.status === "confirmed-nonexistent" ? "border-risk/60 text-risk" : "border-gold/40 text-gold-lum"}`}>{REF_ES[r.status]}</span> Art. {r.article} · {r.law}<br /><span className="text-silver/70">{r.summary}</span></li>
              ))}
            </ul>
          </div>
        )}

        <div className="stone px-5 py-4">
          <p className="mb-2 text-xs text-silver/70">Agentes responsables · participantes (estado real de la ejecución · {analysis.totalMs} ms)</p>
          <ul className="flex flex-wrap gap-1.5 text-xs" data-testid="agent-runs">
            {analysis.runs.map((r) => (
              <li key={r.agent} className={`flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 ${r.status === "completed" ? "border-valid/50 text-valid" : r.status === "skipped" ? "border-silver/30 text-silver/60" : "border-risk/50 text-risk"}`}
                title={r.error ?? `${r.durationMs} ms`}>
                {toKey(r.agent) && <AgentAvatar agent={toKey(r.agent)!} size={22} />}{AGENT_NAME[r.agent]} · {r.status} · {r.findings}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs" role="group" aria-label="Filtros">
          {(["critical", "high", "medium", "low"] as const).map((s) => (
            <button key={s} aria-pressed={sev.includes(s)} onClick={() => setSev((v) => v.includes(s) ? v.filter((x) => x !== s) : [...v, s])}
              className={`rounded-full border px-2.5 py-1 ${sev.includes(s) ? "bg-gold text-obsidian" : "border-gold/30 text-silver"}`}>{SEV_ES[s]}</button>
          ))}
          {(["verified", "pending"] as const).map((s) => (
            <button key={s} aria-pressed={st.includes(s)} onClick={() => setSt((v) => v.includes(s) ? v.filter((x) => x !== s) : [...v, s])}
              className={`rounded-full border px-2.5 py-1 ${st.includes(s) ? "bg-turquoise text-obsidian" : "border-turquoise/30 text-silver"}`}>
              {s === "verified" ? "Verificado" : "Pendiente de revisión"}
            </button>
          ))}
        </div>

        <ul className="max-h-[34vh] space-y-2 overflow-auto pr-1" data-testid="finding-list">
          {visible.length === 0 && <li className="panel p-4 text-sm text-silver/70">Sin hallazgos para este filtro.</li>}
          {visible.map((f) => (
            <li key={f.id}>
              <button onClick={() => select(f)} aria-current={selected === f.id} data-testid="finding-item"
                style={{ borderLeft: `4px solid ${SEV_BAR[f.severity]}` }} className={`panel w-full p-3 text-left text-sm transition hover:border-turquoise/70 ${selected === f.id ? "border-turquoise shadow-[0_0_24px_-8px_#00d9d0]" : ""}`}>
                <span className="flex items-center gap-2">
                  <span className={`rounded border px-1.5 text-[11px] ${SEV_CLASS[f.severity]}`}>{SEV_ES[f.severity]}</span>
                  <span className="font-medium">{f.type}</span>
                  <span className="ml-auto flex items-center gap-1 text-[11px] text-silver/60">{toKey(f.agent) && <AgentAvatar agent={toKey(f.agent)!} size={20} />}{AGENT_NAME[f.agent]} · p.{f.page}</span>
                </span>
                <span className="mt-1 flex items-center gap-1 text-xs text-silver/80">
                  {isPending(f) ? <ShieldAlert size={13} className="text-gold-lum" aria-hidden /> : <ShieldCheck size={13} className="text-valid" aria-hidden />}
                  {VER_ES[f.verification]} · {decisions[f.id] ? (decisions[f.id].approval === "accepted" ? "aceptado" : "rechazado") : "sin decidir"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {sel && (
          <article className="stone space-y-3 p-4 text-sm" data-testid="finding-detail" aria-live="polite">
            <ol className="flex flex-wrap gap-1 text-[10px] uppercase tracking-wide text-silver/60">
              {["Original", "Error", "Evidencia", "Corrección", "Validación humana"].map((s, i) => <li key={s} className="after:ml-1 after:content-['→'] last:after:content-['']">{i + 1}. {s}</li>)}
            </ol>
            <p><span className="text-silver/60">Fragmento original: </span><q className="text-warm">{sel.excerpt}</q></p>
            <p><span className="mr-2 rounded border border-turquoise/40 px-1.5 text-[11px] text-turquoise" data-testid="category">{CAT_ES[sel.category]}</span>{sel.referenceStatus && <span className="mr-2 rounded border border-gold/40 px-1.5 text-[11px] text-gold-lum">{REF_ES[sel.referenceStatus]}</span>}</p>
            <p>{sel.explanation}</p>
            {sel.dissent && <p className="rounded border border-risk/40 p-2 text-xs text-risk" data-testid="dissent">Posición discrepante conservada — {sel.dissent}</p>}
            <p className="text-xs text-silver/70">Método: {sel.method === "deterministic" ? "regla determinista (sin IA)" : "modelo de IA"} · Incertidumbre: {sel.uncertainty} — {sel.uncertaintyNote}</p>
            <div>
              <p className="text-xs text-silver/60">Evidencias</p>
              <ul className="list-disc pl-5 text-xs">{sel.evidence.map((e, i) => <li key={i}>{e.kind === "document-text" ? "Texto del documento" : "Fuente oficial"} ({e.status}): «{e.excerpt.slice(0, 260)}{e.excerpt.length > 260 ? "…" : ""}» — {e.location}
                {e.kind === "official-source" && <span className="block text-silver/60">{e.title} · {e.authority} · art. {e.article} · publicada {e.publishedOn ?? "s/d"} · consultada {e.retrievedAt?.slice(0, 10)} · {e.vigencia} · <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">fuente</a> · hash {e.contentSha256?.slice(0, 10)}…</span>}</li>)}</ul>
              {sel.type === "legal-citation" && !analysis.references && <p className="mt-1 text-xs text-gold-lum">No se consultaron fuentes oficiales en este modo: la cita requiere verificación humana.</p>}
            </div>
            {sel.redTeamNote && <p className="text-xs text-turquoise">Red Team: {sel.redTeamNote}</p>}
            {sel.correction ? (
              <div className="rounded-lg border border-gold/30 p-3">
                <p className="text-xs text-silver/60">Corrección propuesta {sel.correction.substantive ? "(sustantiva: requiere su aprobación expresa)" : "(no sustantiva)"}</p>
                <p className="mt-1"><del className="text-risk">{sel.correction.original}</del> → <ins className="text-valid no-underline">{edit[sel.id] ?? sel.correction.proposed}</ins></p>
                <label className="mt-2 block text-xs text-silver/70">Editar propuesta
                  <input className="field mt-1" value={edit[sel.id] ?? ""} placeholder={sel.correction.proposed}
                    onChange={(e) => setEdit((v) => ({ ...v, [sel.id]: e.target.value }))} data-testid="edit-input" />
                </label>
                <p className="mt-1 text-xs text-silver/60">{sel.correction.rationale}</p>
                {sel.correction.placeholder && <p className="mt-1 text-xs text-gold-lum">Es un marcador: escriba el valor correcto antes de aceptar; de lo contrario no se aplicará.</p>}
              </div>
            ) : <p className="text-xs text-silver/60">Sin corrección automática: requiere decisión humana sobre el contenido.</p>}
            <div className="flex gap-2">
              <button className="btn-gold flex items-center gap-1" onClick={() => decide(sel, "accepted")} data-testid="accept"><Check size={16} />Aceptar</button>
              <button className="btn-ghost flex items-center gap-1" onClick={() => decide(sel, "rejected")} data-testid="reject"><X size={16} />Rechazar</button>
              {decisions[sel.id] && <button className="btn-ghost" onClick={() => decide(sel, "pending")}>Deshacer</button>}
            </div>
          </article>
        )}

        {err && <p role="alert" className="text-sm text-risk">{err}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-gold flex items-center gap-1" onClick={generate} data-testid="generate"><FileDiff size={16} />Generar versión corregida</button>
          <button className="btn-gold flex items-center gap-1" onClick={report} data-testid="report"><Download size={16} />Descargar reporte</button>
        </div>

        {corrected && (
          <div className="stone space-y-3 p-4 text-sm" data-testid="corrected">
            <p className="font-semibold">Comparación original → corregida {corrected.version ? `(v${corrected.version})` : ""}</p>
            {corrected.applied.length === 0 && <p className="text-silver/70">No hay correcciones aceptadas aplicables. El original permanece intacto.</p>}
            <ul className="space-y-2 text-xs">{corrected.applied.map((c) => <li key={c.findingId} className="grid gap-2 sm:grid-cols-2"><div className="rounded-lg border border-risk/40 bg-risk/10 p-2"><p className="mb-1 text-[10px] uppercase tracking-wider text-risk">Antes · p.{c.page}</p><del className="text-warm">{c.from}</del></div><div className="rounded-lg border border-valid/40 bg-valid/10 p-2"><p className="mb-1 text-[10px] uppercase tracking-wider text-valid">Después{c.edited && " (editada)"}</p><ins className="text-warm no-underline">{c.to}</ins></div></li>)}</ul>
            {corrected.skipped.map((s) => <p key={s.findingId} className="text-xs text-gold-lum">Omitida {s.findingId}: {s.reason}</p>)}
            <button className="btn-gold" onClick={() => download("documento-corregido.txt", corrected.text)}>Descargar versión corregida (.txt)</button>
            <p className="text-[11px] text-silver/60">La versión corregida es un archivo nuevo; el documento original no se modifica.</p>
          </div>
        )}
      </section>
    </div>
  );
}

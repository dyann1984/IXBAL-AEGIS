"use client";
import Link from "next/link";
import { useState } from "react";
import { FileSearch, Loader2 } from "lucide-react";
import type { Analysis, Finding } from "@/core/types";
import type { AgentKey } from "./AgentAvatar";
import { ScannerPanel } from "./ScannerPanel";

import { AGENT_IDS_BY_KEY } from "@/lib/agentIds";
export { AGENT_IDS_BY_KEY };
const SEV: Record<Finding["severity"], string> = { critical: "Crítico", high: "Alto", medium: "Medio", low: "Bajo" };
const SEVC: Record<Finding["severity"], string> = { critical: "text-risk border-risk/60", high: "text-risk border-risk/40", medium: "text-gold-lum border-gold/40", low: "text-silver border-silver/30" };
type Item = { id: string; name: string; createdAt: string };

function FindingCard({ f, id }: { f: Finding; id: string }) {
  return (
    <li className="panel space-y-2 p-3 text-sm" data-testid="agent-finding">
      <div className="flex flex-wrap items-center gap-2"><span className={`rounded border px-1.5 text-[11px] ${SEVC[f.severity]}`}>{SEV[f.severity]}</span><strong>{f.type}</strong><span className="ml-auto text-[11px] text-silver/60">p.{f.page} · posición {f.start}–{f.end} · {f.verification}</span></div>
      <p><span className="text-silver/60">Fragmento original: </span><q>{f.excerpt}</q></p>
      <p className="text-silver">{f.explanation}</p>
      {f.evidence.length > 0 && <ul className="list-disc pl-5 text-xs text-silver/80">{f.evidence.map((e, i) => <li key={i}>{e.kind === "document-text" ? "Texto del documento" : "Fuente oficial"} ({e.status}): «{e.excerpt.slice(0, 220)}{e.excerpt.length > 220 ? "…" : ""}»{e.url && <> — <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">fuente</a></>}</li>)}</ul>}
      {f.correction && <p className="text-xs"><span className="text-silver/60">Corrección propuesta: </span><del className="text-risk">{f.correction.original}</del> → <ins className="text-valid no-underline">{f.correction.proposed}</ins></p>}
      {f.redTeamNote && <p className="text-xs text-turquoise">Red Team: {f.redTeamNote}</p>}
      {f.dissent && <p className="text-xs text-risk">Discrepancia: {f.dissent}</p>}
      <Link href={`/review/${id}`} className="text-xs text-turquoise underline">Abrir en la revisión (aceptar / rechazar)</Link>
    </li>
  );
}

function LegalLookup({ analysis }: { analysis: Analysis | null }) {
  const [law, setLaw] = useState(""); const [art, setArt] = useState(""); const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ verdict: { status: string; verification: string; summary: string; notes: string[]; uncertainty: string; sourceError?: string; evidence: { excerpt: string; url?: string; title?: string; authority?: string; article?: string; retrievedAt?: string; vigencia?: string }[] } } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setRes(null);
    try {
      const r = await fetch("/api/legal/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ law, article: art }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`); setRes(j);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  return (
    <section className="stone space-y-3 p-4" data-testid="legal-lookup" aria-label="Buscador de legislación">
      <h2 className="font-display text-lg text-gold-lum">Buscador de legislación y artículos</h2>
      <p className="text-xs text-silver/70">Consulta el índice oficial de leyes federales (Cámara de Diputados) mediante HELIOS. Solo salen el nombre de la ley y el número de artículo; «no encontrado» no significa «no existe».</p>
      <form onSubmit={go} className="flex flex-wrap items-end gap-2">
        <label className="min-w-[220px] flex-1 text-xs">Ley o código<input className="field mt-1" value={law} onChange={(e) => setLaw(e.target.value)} placeholder="Código Civil Federal" data-testid="lookup-law" /></label>
        <label className="w-28 text-xs">Artículo<input className="field mt-1" value={art} onChange={(e) => setArt(e.target.value)} placeholder="1792" data-testid="lookup-article" /></label>
        <button className="btn-gold flex items-center gap-2" disabled={busy} data-testid="lookup-run">{busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileSearch size={16} aria-hidden />} Buscar y verificar</button>
      </form>
      {err && <p role="alert" className="text-sm text-risk">{err}</p>}
      {res && (
        <div className="space-y-2 text-sm" data-testid="lookup-result">
          <p><span className="rounded border border-turquoise/40 px-1.5 text-xs text-turquoise">{res.verdict.status}</span> <span className="text-xs text-silver/60">{res.verdict.verification} · incertidumbre {res.verdict.uncertainty}</span></p>
          <p>{res.verdict.summary}</p>
          {res.verdict.sourceError && <p className="text-xs text-gold-lum">Error de fuente: {res.verdict.sourceError}</p>}
          {res.verdict.notes.map((n, i) => <p key={i} className="text-xs text-silver/70">{n}</p>)}
          {res.verdict.evidence.map((e, i) => <blockquote key={i} className="rounded border border-gold/30 p-2 text-xs">«{e.excerpt}»<br /><span className="text-silver/60">{e.title} · {e.authority} · art. {e.article} · {e.vigencia}{e.url && <> · <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">fuente oficial</a></>}</span></blockquote>)}
        </div>
      )}
      {analysis?.references && analysis.references.length > 0 && (
        <div data-testid="doc-references"><p className="mb-1 text-xs text-gold-lum">Referencias ya verificadas en «{analysis.documentName}»</p>
          <ul className="space-y-1 text-xs">{analysis.references.map((r, i) => <li key={i}><span className="rounded border border-gold/40 px-1 text-gold-lum">{r.status}</span> Art. {r.article} · {r.law} <span className="text-silver/60">— {r.summary}</span></li>)}</ul></div>
      )}
    </section>
  );
}

function IntegrityCheck({ analysis }: { analysis: Analysis }) {
  const [out, setOut] = useState<string | null>(null);
  async function check(f: File | undefined) {
    if (!f) return; const h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()))).map((b) => b.toString(16).padStart(2, "0")).join("");
    setOut(h === analysis.sha256 ? `COINCIDE: «${f.name}» es idéntico al documento analizado (SHA-256 ${h.slice(0, 16)}…).` : `NO COINCIDE: «${f.name}» tiene SHA-256 ${h.slice(0, 16)}… y el analizado ${analysis.sha256.slice(0, 16)}….`);
  }
  return (
    <section className="stone space-y-2 p-4 text-sm" data-testid="integrity">
      <h2 className="font-display text-lg text-gold-lum">Integridad del documento</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs"><dt className="text-silver/60">SHA-256</dt><dd className="break-all font-mono">{analysis.sha256}</dd><dt className="text-silver/60">Tipo / tamaño</dt><dd>{analysis.mime} · {analysis.sizeBytes} bytes</dd><dt className="text-silver/60">Advertencias de extracción</dt><dd>{analysis.document.warnings.length ? analysis.document.warnings.join(" · ") : "ninguna"}</dd></dl>
      <label className="btn-ghost inline-block cursor-pointer px-3 py-1.5 text-xs">Verificar un archivo contra este hash<input type="file" className="sr-only" data-testid="integrity-file" onChange={(e) => void check(e.target.files?.[0])} /></label>
      {out && <p role="status" className={`text-xs ${out.startsWith("COINCIDE") ? "text-valid" : "text-risk"}`} data-testid="integrity-result">{out}</p>}
    </section>
  );
}

export function AgentWorkspace({ agent, list, analysis, persist }: { agent: AgentKey; list: Item[]; analysis: Analysis | null; canUpload?: boolean; persist: boolean }) {
  const ids = AGENT_IDS_BY_KEY[agent];
  const mine = analysis ? analysis.findings.filter((f) => ids.includes(f.agent)) : [];
  const run = analysis?.runs.find((r) => ids.includes(r.agent));
  const [showNew, setShowNew] = useState(!analysis);
  const view = agent === "redteam" ? (analysis?.findings ?? []).filter((f) => f.redTeamNote || f.dissent || f.verification === "REJECTED" || f.verification === "CONFLICT") : mine;
  return (
    <div className="space-y-5">
      <section className="stone p-4" aria-label="Documento de trabajo" data-testid="agent-source">
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg text-gold-lum">Documento</h2>
          <button className="btn-gold ml-auto px-3 py-1.5 text-xs" onClick={() => setShowNew((v) => !v)} data-testid="agent-new-doc">{showNew ? "Ocultar carga" : "Analizar un documento nuevo"}</button></div>
        {list.length > 0 ? <ul className="mt-2 flex flex-wrap gap-2 text-xs">{list.map((a) => <li key={a.id}><Link href={`/agents/${agent}?id=${a.id}`} className={`block max-w-[260px] truncate rounded border px-2 py-1 ${analysis?.id === a.id ? "border-turquoise text-turquoise" : "border-gold/30 text-silver"}`}>{a.name}</Link></li>)}</ul> : <p className="mt-2 text-xs text-silver/70">Aún no hay documentos analizados: cargue uno para que {agent.toUpperCase()} trabaje sobre él.</p>}
        {showNew && <div className="mt-4"><ScannerPanel mode={persist ? "persist" : "transient"} after={persist ? (id) => `/agents/${agent}?id=${id}` : undefined} /></div>}
      </section>

      {analysis && (
        <>
          <section className="stone grid gap-3 p-4 text-sm sm:grid-cols-4" aria-label="Estado de ejecución" data-testid="agent-run">
            <div><p className="text-[11px] text-silver/60">Estado real</p><p className="font-semibold">{agent === "ixbal" || run ? (run?.status ?? "—") : "sin ejecución registrada"}</p></div>
            <div><p className="text-[11px] text-silver/60">Hallazgos</p><p className="font-semibold">{run ? run.findings : view.length}</p></div>
            <div><p className="text-[11px] text-silver/60">Duración</p><p className="font-semibold">{run ? `${run.durationMs} ms` : "—"}</p></div>
            <div><p className="text-[11px] text-silver/60">Documento</p><Link className="text-turquoise underline" href={`/review/${analysis.id}`}>Abrir revisión</Link></div>
          </section>

          {agent === "ixbal" && (
            <section className="stone space-y-3 p-4 text-sm" data-testid="ixbal-panel">
              <h2 className="font-display text-lg text-gold-lum">Revisión integral · «{analysis.documentName}»</h2>
              <p className="text-xs text-silver/70">Índice orientativo de riesgo {analysis.risk.index}/100 · {analysis.findings.length} hallazgos · modo {analysis.mode}. {analysis.risk.methodology}</p>
              <ul className="grid gap-2 sm:grid-cols-3">{analysis.runs.map((r) => <li key={r.agent} className="rounded border border-gold/20 p-2 text-xs"><strong>{r.agent}</strong> · {r.status} · {r.findings} hallazgos · {r.durationMs} ms{r.error && <span className="block text-risk">{r.error}</span>}</li>)}</ul>
              <div className="flex flex-wrap gap-2"><Link className="btn-gold px-3 py-1.5" href={`/review/${analysis.id}`}>Abrir revisión completa</Link><Link className="btn-ghost px-3 py-1.5" href={`/studio?id=${analysis.id}`}>Doc Studio</Link><Link className="btn-ghost px-3 py-1.5" href="/chronos">CHRONOS</Link></div>
            </section>
          )}
          {(agent === "kin" || agent === "helios") && <LegalLookup analysis={analysis} />}
          {agent === "chronos" && (
            <section className="stone space-y-2 p-4 text-sm" data-testid="chronos-panel"><h2 className="font-display text-lg text-gold-lum">Cronología extraída</h2>
              {analysis.timeline.length === 0 ? <p className="text-xs text-silver/70">No se detectaron fechas en este documento.</p> : <ol className="space-y-1 text-xs">{[...analysis.timeline].sort((a, b) => a.iso.localeCompare(b.iso)).map((t, i) => <li key={i} className="flex gap-3"><time className="w-24 shrink-0 text-turquoise">{t.iso}</time><span>«{t.raw}» · p.{t.page} · {t.role}</span></li>)}</ol>}
              <Link className="btn-ghost inline-block px-3 py-1.5 text-xs" href="/chronos">Calendario y exportación ICS</Link></section>
          )}
          {agent === "aegis" && <IntegrityCheck analysis={analysis} />}
          {agent === "ahtzib" && <p className="text-xs text-silver/70">AH TZ’IB propone correcciones mecánicas (ortografía y concordancia). Acepte o rechace cada una en la revisión, compare versiones y exporte en <Link className="text-turquoise underline" href={`/studio?id=${analysis.id}`}>Doc Studio</Link>.</p>}
          {agent === "redteam" && <p className="text-xs text-silver/70">RED TEAM audita de forma independiente: aquí se listan los hallazgos que degradó, rechazó o dejó en conflicto, con ambas posiciones.</p>}

          <section aria-label="Hallazgos del agente"><h2 className="mb-2 font-display text-lg text-gold-lum">Resultados de {agent.toUpperCase()} ({view.length})</h2>
            {view.length === 0 ? <p className="stone p-4 text-sm text-silver/70" data-testid="agent-empty">{run ? `${agent.toUpperCase()} se ejecutó (${run.status}) y no emitió hallazgos sobre este documento. Una ausencia de hallazgos no significa que el documento sea jurídicamente seguro.` : "Este agente no tiene ejecución registrada para el documento seleccionado."}</p> : <ul className="space-y-3">{view.map((f) => <FindingCard key={f.id} f={f} id={analysis.id} />)}</ul>}
          </section>
        </>
      )}
      {!analysis && (agent === "kin" || agent === "helios") && <LegalLookup analysis={null} />}
    </div>
  );
}
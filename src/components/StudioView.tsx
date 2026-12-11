"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Bold, Check, FileDown, FilePlus2, FileText, Heading1, Heading2, Italic, List, Redo2, RotateCw, Save, Trash2, Undo2, Upload, X } from "lucide-react";
import type { Analysis } from "@/core/types";
import type { DecisionMap } from "@/core/corrections";
import { blocksToHtml, blocksToText, htmlToBlocks, sanitizeHtml, textToBlocks } from "@/studio/blocks";
import { buildLegalDiff, compareDocs, correctedText, type Seg } from "@/studio/diff";
import { blocksToDocx, blocksToPdf, PDF_TO_WORD_WARNING, WORD_TO_PDF_WARNING } from "@/studio/export";
import Link from "next/link";
import { addNote, addVisualSignature, deletePages, highlight, mergePdfs, pageCount, reorderPages, rotatePages, splitPdf, VISUAL_SIGNATURE_LABEL } from "@/studio/pdfops";
import { reportBlocks } from "@/studio/report";

type Props = { analyses: { id: string; name: string }[]; current: { analysis: Analysis; decisions: DecisionMap; versions: { n: number; label: string; sha256: string }[] } | null; readOnlyDemo: boolean };
const MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };

function save(bytes: Uint8Array, name: string, mime: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mime }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const Diff = ({ segs }: { segs: Seg[] }) => (
  <span>{segs.map((s, i) => s.type === "eq" ? <span key={i}>{s.text}</span> : s.type === "add" ? <ins key={i} className="bg-valid/20 text-valid no-underline">{s.text}</ins> : <del key={i} className="bg-risk/20 text-risk">{s.text}</del>)}</span>
);

export function StudioView({ analyses, current, readOnlyDemo }: Props) {
  const originalText = useMemo(() => current?.analysis.document.pages.map((p) => p.text).join("\n\n") ?? "", [current]);
  const [decisions, setDecisions] = useState<DecisionMap>(current?.decisions ?? {});
  const [title, setTitle] = useState(current?.analysis.documentName.replace(/\.[^.]+$/, "") ?? "Documento nuevo");
  const [tab, setTab] = useState<"editor" | "pdf" | "diff" | "compare" | "report">("editor");
  const [status, setStatus] = useState<{ kind: "ok" | "warn" | "err"; text: string }>({ kind: "ok", text: "Listo" });
  const [saved, setSaved] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const editor = useRef<HTMLDivElement>(null);
  const storeKey = `ixbal-studio-${current?.analysis.id ?? "new"}`;

  // ---- editor content: restore draft, else original ----
  useEffect(() => {
    if (!editor.current) return;
    const draft = localStorage.getItem(storeKey);
    editor.current.innerHTML = draft ? sanitizeHtml(draft) : blocksToHtml(textToBlocks(originalText));
  }, [storeKey, originalText]);
  const html = () => editor.current?.innerHTML ?? "";
  const onInput = () => { setStatus({ kind: "warn", text: "Cambios sin guardar" }); };
  const saveDraft = useCallback(() => { localStorage.setItem(storeKey, html()); setSaved(new Date().toLocaleTimeString()); setStatus({ kind: "ok", text: "Borrador guardado en este navegador" }); }, [storeKey]);
  useEffect(() => { const t = setInterval(() => { if (editor.current) { localStorage.setItem(storeKey, editor.current.innerHTML); setSaved(new Date().toLocaleTimeString()); } }, 15000); return () => clearInterval(t); }, [storeKey]);
  const cmd = (c: string, v?: string) => { editor.current?.focus(); document.execCommand(c, false, v); onInput(); };
  const setContent = (text: string) => { if (editor.current) editor.current.innerHTML = blocksToHtml(textToBlocks(text)); onInput(); };

  // ---- legal diff ----
  const diff = useMemo(() => (current ? buildLegalDiff(current.analysis, decisions) : []), [current, decisions]);
  async function decide(findingId: string, approval: "accepted" | "rejected" | "pending", editedText?: string) {
    if (!current) return;
    const next = { ...decisions };
    if (approval === "pending") delete next[findingId]; else next[findingId] = { approval, editedText };
    setDecisions(next);
    const r = await fetch(`/api/review/${current.analysis.id}/decision`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ findingId, approval, editedText }) });
    setStatus(r.ok ? { kind: "ok", text: "Decisión registrada" } : { kind: "err", text: "No se pudo registrar la decisión" });
  }
  const fixed = useMemo(() => (current ? correctedText(current.analysis, decisions) : null), [current, decisions]);
  const loadCorrected = () => { if (!fixed) return; setContent(fixed.text); setStatus({ kind: "ok", text: `Versión corregida cargada (${fixed.applied.length} cambios aceptados)` }); setTab("editor"); };

  // ---- exports ----
  const fileBase = title.replace(/[^\w\- áéíóúñ]/gi, "").trim().replace(/\s+/g, "_") || "documento";
  async function exportAs(kind: "pdf" | "docx") {
    setBusy(kind);
    try {
      const blocks = htmlToBlocks(html());
      const meta = { title, brand: true, footer: current ? `IXBAL AEGIS · ${current.analysis.documentName} · original SHA-256 ${current.analysis.sha256.slice(0, 12)}…` : undefined };
      const r = kind === "pdf" ? await blocksToPdf(blocks, meta) : await blocksToDocx(blocks, meta);
      save(r.bytes, `${fileBase}${current ? "-corregido" : ""}.${kind}`, MIME[kind]);
      setWarnings([...(kind === "pdf" ? [WORD_TO_PDF_WARNING] : []), ...r.warnings]);
      setStatus({ kind: "ok", text: `Exportado ${kind.toUpperCase()}` });
    } catch (e) { setStatus({ kind: "err", text: `Error de exportación: ${(e as Error).message}` }); } finally { setBusy(null); }
  }
  async function exportReport(kind: "pdf" | "docx") {
    if (!current) return;
    setBusy("report");
    try {
      const blocks = reportBlocks(current.analysis, decisions);
      const meta = { title: "Reporte jurídico", brand: true, footer: `IXBAL AEGIS · Reporte ${current.analysis.id.slice(0, 8)} · SHA-256 ${current.analysis.sha256.slice(0, 12)}…` };
      const r = kind === "pdf" ? await blocksToPdf(blocks, meta) : await blocksToDocx(blocks, meta);
      save(r.bytes, `reporte-${current.analysis.id.slice(0, 8)}.${kind}`, MIME[kind]);
      setStatus({ kind: "ok", text: `Reporte ${kind.toUpperCase()} exportado` });
    } finally { setBusy(null); }
  }

  // ---- import ----
  async function importFile(f: File) {
    setBusy("import");
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = await fetch("/api/studio/import", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      setTitle(j.name.replace(/\.[^.]+$/, ""));
      setContent(j.pages.map((p: { text: string }) => p.text).join("\n\n"));
      setWarnings([...(j.warnings ?? []), ...(j.mime === MIME.pdf ? [PDF_TO_WORD_WARNING] : [])]);
      setStatus({ kind: "ok", text: `Importado ${j.name} (SHA-256 ${j.sha256.slice(0, 10)}…) — el original no se modifica` });
      if (j.mime === MIME.pdf) setPdf(new Uint8Array(await f.arrayBuffer()));
    } catch (e) { setStatus({ kind: "err", text: (e as Error).message }); } finally { setBusy(null); }
  }

  // ---- PDF workspace ----
  const [pdf, setPdf] = useState<Uint8Array | null>(null);
  const [history, setHistory] = useState<Uint8Array[]>([]);
  const [pages, setPages] = useState(0);
  const [sel, setSel] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [rangeSpec, setRangeSpec] = useState("1");
  const [sigName, setSigName] = useState("");
  const [noteText, setNoteText] = useState("");
  // Syncs an external resource (blob URL) with the PDF bytes; cleanup revokes it.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!pdf) { setUrl(null); setPages(0); return; }
    const u = URL.createObjectURL(new Blob([pdf as BlobPart], { type: MIME.pdf }));
    setUrl(u); pageCount(pdf).then(setPages).catch(() => setPages(0));
    return () => URL.revokeObjectURL(u);
  }, [pdf]);
  /* eslint-enable react-hooks/set-state-in-effect */
  const apply = async (fn: (b: Uint8Array) => Promise<Uint8Array>, ok: string) => {
    if (!pdf) return;
    try { const out = await fn(pdf); setHistory((h) => [...h, pdf]); setPdf(out); setStatus({ kind: "ok", text: ok }); }
    catch (e) { setStatus({ kind: "err", text: (e as Error).message }); }
  };
  const loadPdfFiles = async (files: FileList | null, append: boolean) => {
    if (!files?.length) return;
    const list = await Promise.all([...files].map(async (f) => new Uint8Array(await f.arrayBuffer())));
    try {
      if (append && pdf) { setHistory((h) => [...h, pdf]); setPdf(await mergePdfs([pdf, ...list])); setStatus({ kind: "ok", text: "PDF unidos" }); }
      else if (list.length > 1) { setPdf(await mergePdfs(list)); setStatus({ kind: "ok", text: "PDF unidos" }); }
      else { setPdf(list[0]); setHistory([]); setStatus({ kind: "ok", text: "PDF abierto (el archivo original no se modifica)" }); }
    } catch (e) { setStatus({ kind: "err", text: `PDF inválido: ${(e as Error).message}` }); }
  };

  // ---- compare ----
  const [cmpB, setCmpB] = useState("");
  const cmp = useMemo(() => (cmpB ? compareDocs(originalText || blocksToText(htmlToBlocks("")), cmpB) : null), [cmpB, originalText]);
  const [improve, setImprove] = useState<{ original: string; rewrite: string; notes: string; ok: boolean; model: string } | null>(null);
  async function improveSelection() {
    const text = window.getSelection()?.toString() ?? "";
    if (text.length < 10) return setStatus({ kind: "warn", text: "Seleccione al menos 10 caracteres en el editor" });
    setBusy("improve"); setStatus({ kind: "warn", text: "Consultando el modelo local (puede tardar)…" });
    try {
      const r = await fetch("/api/studio/improve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setImprove({ original: text, rewrite: j.rewrite, notes: j.notes, ok: j.numbersPreserved, model: `${j.provider} · ${j.model}` });
      setStatus({ kind: "ok", text: "Propuesta lista: requiere su aprobación" });
    } catch (e) { setStatus({ kind: "err", text: (e as Error).message }); } finally { setBusy(null); }
  }

  const byAgent = (a: string) => current?.analysis.findings.filter((f) => f.agent === a) ?? [];
  const tabBtn = (id: typeof tab, label: string) => <button key={id} onClick={() => setTab(id)} className={`rounded-t-lg border-b-2 px-4 py-1.5 text-sm transition ${tab === id ? "border-gold bg-gold/15 text-gold-lum" : "border-transparent text-silver hover:text-warm"}`} data-testid={`tab-${id}`}>{label}</button>;
  const tb = "rounded border border-gold/30 p-1.5 text-silver hover:bg-white/5 hover:text-warm disabled:opacity-40";

  return (
    <div className="space-y-3" data-testid="studio">
      {/* quick actions: every Studio capability one click away */}
      <nav className="stone flex flex-wrap items-center gap-2 p-3 text-sm" aria-label="Acciones de Doc Studio" data-testid="studio-quick">
        <button className="btn-ghost px-3 py-1.5" onClick={() => setTab("editor")} data-testid="q-edit">Editar</button>
        <button className="btn-ghost px-3 py-1" disabled={!!busy} onClick={() => exportAs("docx")} data-testid="q-convert" title="Convierte el contenido a DOCX (o use PDF en la barra)">Convertir</button>
        <Link className="btn-ghost px-3 py-1" href="/scan" data-testid="q-scan">Escanear</Link>
        <button className="btn-ghost px-3 py-1" onClick={() => setTab("pdf")} data-testid="q-merge">Unir</button>
        <button className="btn-ghost px-3 py-1" onClick={() => setTab("pdf")} data-testid="q-split">Dividir</button>
        <button className="btn-ghost px-3 py-1" onClick={() => setTab("pdf")} data-testid="q-sign">Firmar visualmente</button>
        <button className="btn-ghost px-3 py-1" onClick={() => setTab("diff")} data-testid="q-fix">Corregir</button>
        <button className="btn-gold px-3 py-1" onClick={() => setTab("report")} data-testid="q-export">Exportar</button>
      </nav>
      {/* top toolbar */}
      <div className="stone flex flex-wrap items-center gap-2 p-2.5 lg:sticky lg:top-2 lg:z-20" role="toolbar" aria-label="Herramientas">
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="field max-w-xs" aria-label="Título del documento" />
        <button className={tb} title="Documento nuevo" onClick={() => { if (editor.current) editor.current.innerHTML = "<p></p>"; setTitle("Documento nuevo"); onInput(); }}><FilePlus2 size={16} /></button>
        <label className={`${tb} cursor-pointer`} title="Importar DOCX/PDF/TXT"><Upload size={16} /><input type="file" className="sr-only" data-testid="studio-import" accept=".docx,.pdf,.txt,.png,.jpg,.jpeg" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} /></label>
        <span className="mx-1 h-5 w-px bg-gold/30" />
        <button className={tb} title="Negrita" onClick={() => cmd("bold")}><Bold size={16} /></button>
        <button className={tb} title="Cursiva" onClick={() => cmd("italic")}><Italic size={16} /></button>
        <button className={tb} title="Título 1" onClick={() => cmd("formatBlock", "h1")}><Heading1 size={16} /></button>
        <button className={tb} title="Título 2" onClick={() => cmd("formatBlock", "h2")}><Heading2 size={16} /></button>
        <button className={tb} title="Lista" onClick={() => cmd("insertUnorderedList")}><List size={16} /></button>
        <button className={tb} title="Deshacer" onClick={() => cmd("undo")}><Undo2 size={16} /></button>
        <button className={tb} title="Rehacer" onClick={() => cmd("redo")}><Redo2 size={16} /></button>
        <span className="mx-1 h-5 w-px bg-gold/30" />
        <button className={tb} title="Guardar borrador" onClick={saveDraft} data-testid="save-draft"><Save size={16} /></button>
        <button className="btn-gold flex items-center gap-1 px-3 py-1 text-sm" disabled={!!busy} onClick={() => exportAs("pdf")} data-testid="export-pdf"><FileDown size={15} />PDF</button>
        <button className="btn-ghost flex items-center gap-1 px-3 py-1 text-sm" disabled={!!busy} onClick={() => exportAs("docx")} data-testid="export-docx"><FileText size={15} />DOCX</button>
        <div className="ml-auto flex items-center gap-3 text-xs" role="status" data-testid="studio-status">
          <span className={status.kind === "ok" ? "text-valid" : status.kind === "warn" ? "text-gold-lum" : "text-risk"}>{busy ? `Procesando (${busy})…` : status.text}</span>
          {saved && <span className="text-silver/60">guardado {saved}</span>}
        </div>
      </div>
      {warnings.length > 0 && <div className="panel border-gold/40 p-2 text-xs text-gold-lum" role="alert" data-testid="studio-warnings">{warnings.map((w, i) => <p key={i}>⚠ {w}</p>)}</div>}

      <div className="grid gap-3 lg:grid-cols-[170px_1fr_320px]">
        {/* left: pages / documents */}
        <aside className="stone max-h-[78vh] space-y-2 overflow-auto p-3 text-xs" aria-label="Páginas y documentos">
          <p className="font-display text-sm uppercase tracking-wider text-gold-lum">Vista de páginas</p>
          <p className="text-[10px] uppercase tracking-widest text-turquoise">Documentos analizados</p>
          {analyses.length === 0 && <p className="text-silver/60">Sin análisis. Cree uno en «Nueva revisión».</p>}
          {analyses.map((a) => <a key={a.id} href={`/studio?id=${a.id}`} className={`block truncate rounded px-1 py-0.5 hover:bg-white/5 ${current?.analysis.id === a.id ? "text-turquoise" : "text-silver"}`}>{a.name}</a>)}
          {pdf && <>
            <p className="pt-2 font-semibold text-gold-lum">Páginas PDF ({pages})</p>
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} onClick={() => { setSel(i); setTab("pdf"); }} className={`block w-full rounded border px-2 py-1 text-left ${sel === i ? "border-turquoise text-turquoise" : "border-gold/20 text-silver"}`}>Página {i + 1}</button>
            ))}
          </>}
        </aside>

        {/* center */}
        <main className="stone min-h-[60vh] p-4">
          <div className="mb-2 flex flex-wrap gap-1 border-b border-gold/20 pb-2">
            {tabBtn("editor", "Editor")}{tabBtn("pdf", "PDF")}{tabBtn("diff", "AEGIS Legal Diff")}{tabBtn("compare", "Comparar")}{tabBtn("report", "Reporte")}
          </div>
          <div className={tab === "editor" ? "" : "hidden"}>
            <div ref={editor} contentEditable suppressContentEditableWarning onInput={onInput} onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }} onDrop={(e) => e.preventDefault()} className="prose-doc mx-auto min-h-[56vh] max-w-3xl rounded-sm bg-[#f6f3ea] p-6 leading-relaxed text-[#10201f] shadow-[0_14px_50px_-12px_#000,0_0_0_1px_#d4af37aa] outline-none focus:ring-2 focus:ring-turquoise md:p-10 [&_h1]:mb-2 [&_h1]:font-display [&_h1]:text-2xl [&_h1]:text-[#5a4410] [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-[#5a4410] [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6" data-testid="editor" aria-label="Editor de documento" role="textbox" aria-multiline />
            <p className="mt-1 text-[11px] text-silver/60">El texto original no se sobrescribe: las exportaciones son copias nuevas. Edición de texto original de PDF no soportada; los PDF se manipulan por páginas.</p>
          </div>

          {tab === "pdf" && (
            <div className="space-y-3" data-testid="pdf-pane">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="btn-ghost cursor-pointer px-3 py-1">Abrir PDF(s)<input type="file" accept="application/pdf" multiple className="sr-only" data-testid="pdf-open" onChange={(e) => loadPdfFiles(e.target.files, false)} /></label>
                <label className="btn-ghost cursor-pointer px-3 py-1">Unir con otro PDF<input type="file" accept="application/pdf" multiple className="sr-only" data-testid="pdf-merge" onChange={(e) => loadPdfFiles(e.target.files, true)} /></label>
                <button className="btn-ghost px-3 py-1" disabled={!pdf} onClick={async () => { const b = blocksToText(htmlToBlocks(html())); void b; const r = await blocksToPdf(htmlToBlocks(html()), { title, brand: true }); setHistory((h) => (pdf ? [...h, pdf] : h)); setPdf(r.bytes); }}>Usar editor como PDF</button>
                <button className="btn-ghost px-3 py-1" disabled={!history.length} onClick={() => { const h = [...history]; setPdf(h.pop()!); setHistory(h); }} data-testid="pdf-undo">Deshacer operación</button>
                {pdf && <button className="btn-gold px-3 py-1" onClick={() => save(pdf, `${fileBase}-editado.pdf`, MIME.pdf)} data-testid="pdf-download">Descargar PDF</button>}
              </div>
              {pdf ? <>
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  Página {sel + 1}/{pages}:
                  <button className={tb} title="Rotar 90°" onClick={() => apply((b) => rotatePages(b, [sel], 90), "Página rotada")}><RotateCw size={14} /></button>
                  <button className={tb} title="Subir" disabled={sel === 0} onClick={() => apply(async (b) => { const o = Array.from({ length: pages }, (_, i) => i); [o[sel - 1], o[sel]] = [o[sel], o[sel - 1]]; setSel(sel - 1); return reorderPages(b, o); }, "Páginas reordenadas")}><ArrowUp size={14} /></button>
                  <button className={tb} title="Bajar" disabled={sel >= pages - 1} onClick={() => apply(async (b) => { const o = Array.from({ length: pages }, (_, i) => i); [o[sel + 1], o[sel]] = [o[sel], o[sel + 1]]; setSel(sel + 1); return reorderPages(b, o); }, "Páginas reordenadas")}><ArrowDown size={14} /></button>
                  <button className={tb} title="Eliminar (de esta copia)" disabled={pages < 2} onClick={() => apply(async (b) => { const r = await deletePages(b, [sel]); setSel(Math.max(0, sel - 1)); return r; }, "Página eliminada de la copia")}><Trash2 size={14} /></button>
                  <input value={rangeSpec} onChange={(e) => setRangeSpec(e.target.value)} className="field w-28" aria-label="Rangos" placeholder="1-2;3-4" />
                  <button className="btn-ghost px-2 py-0.5" onClick={async () => { try { const parts = await splitPdf(pdf, rangeSpec); parts.forEach((p, i) => save(p, `${fileBase}-parte${i + 1}.pdf`, MIME.pdf)); setStatus({ kind: "ok", text: `${parts.length} archivo(s) generados` }); } catch (e) { setStatus({ kind: "err", text: (e as Error).message }); } }} data-testid="pdf-split">Dividir</button>
                  <button className="btn-ghost px-2 py-0.5" onClick={() => apply((b) => highlight(b, sel, { x: 50, y: 700, w: 400, h: 14 }), "Resaltado agregado en la página")}>Resaltar</button>
                  <input value={noteText} onChange={(e) => setNoteText(e.target.value)} className="field w-32" placeholder="Nota" aria-label="Texto de la nota" />
                  <button className="btn-ghost px-2 py-0.5" disabled={!noteText} onClick={() => apply((b) => addNote(b, sel, { x: 50, y: 660 }, noteText), "Nota agregada")}>Anotar</button>
                  <input value={sigName} onChange={(e) => setSigName(e.target.value)} className="field w-32" placeholder="Nombre" aria-label="Nombre de la firma visual" />
                  <button className="btn-ghost px-2 py-0.5" disabled={!sigName} onClick={() => apply((b) => addVisualSignature(b, sel, { x: 60, y: 100 }, sigName), "Firma visual insertada")} title={VISUAL_SIGNATURE_LABEL}>Firma visual</button>
                </div>
                <p className="text-[11px] text-gold-lum">La firma visual NO es una firma electrónica avanzada ni cualificada y no tiene validez criptográfica. Las operaciones crean una copia; usa «Deshacer operación».</p>
                {url && <iframe title="Vista previa PDF" src={`${url}#page=${sel + 1}`} className="h-[55vh] w-full rounded border border-gold/20 bg-white" data-testid="pdf-frame" />}
              </> : <p className="text-sm text-silver/70">Abra uno o varios PDF para verlos, unirlos, dividirlos, rotarlos, reordenarlos, anotarlos o firmarlos visualmente.</p>}
            </div>
          )}

          {tab === "diff" && (
            <div className="space-y-3" data-testid="legal-diff">
              {!current && <p className="text-sm text-silver/70">Abra un documento analizado desde la columna izquierda para ver las correcciones propuestas por los agentes.</p>}
              {current && diff.length === 0 && <p className="text-sm text-silver/70">Los agentes no propusieron correcciones.</p>}
              {diff.map((d) => (
                <article key={d.findingId} className="rounded border border-gold/20 p-3 text-sm" data-testid="diff-item">
                  <header className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded border border-turquoise/40 px-1.5 text-turquoise">{d.agent.toUpperCase()}</span><span className="text-silver/70">{d.type} · pág. {d.page}</span>
                    <span className={d.status === "accepted" ? "text-valid" : d.status === "rejected" ? "text-risk" : "text-gold-lum"}>{d.status === "accepted" ? "aceptada" : d.status === "rejected" ? "rechazada" : "pendiente"}</span>
                    {d.needsHumanApproval && <span className="text-gold-lum">requiere aprobación humana</span>}
                    <span className="text-silver/60">auditoría: {d.audit.verification}</span>
                  </header>
                  <p className="mt-2"><span className="text-silver/60">Original: </span><del className="bg-risk/20 text-risk">{d.original}</del></p>
                  <p><span className="text-silver/60">Propuesto: </span><ins className="bg-valid/20 text-valid no-underline">{d.proposed || "(vacío)"}</ins></p>
                  <p className="text-xs text-silver/70">Diferencia: <Diff segs={d.segments} /></p>
                  <p className="mt-1 text-xs text-silver/80">Justificación: {d.rationale}</p>
                  {d.audit.dissent && <p className="text-xs text-risk">Disenso: {d.audit.dissent}</p>}
                  {d.evidence.slice(0, 2).map((e, i) => <p key={i} className="text-[11px] text-silver/60">Evidencia ({e.kind}): «{e.excerpt.slice(0, 160)}» {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-turquoise underline">fuente</a>}</p>)}
                  <div className="mt-2 flex flex-wrap gap-1">
                    <button className="btn-gold px-2 py-0.5 text-xs" onClick={() => decide(d.findingId, "accepted")} data-testid="diff-accept"><Check size={12} className="inline" /> Aceptar</button>
                    <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => decide(d.findingId, "rejected")}><X size={12} className="inline" /> Rechazar</button>
                    <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => { const t = window.prompt("Editar la propuesta:", d.proposed); if (t !== null) decide(d.findingId, "accepted", t); }}>Editar</button>
                    <button className="btn-ghost px-2 py-0.5 text-xs" disabled={d.status === "pending"} onClick={() => decide(d.findingId, "pending")}>Deshacer</button>
                  </div>
                </article>
              ))}
              {current && <button className="btn-gold px-3 py-1 text-sm" onClick={loadCorrected} data-testid="load-corrected">Generar documento corregido ({fixed?.applied.length ?? 0} aceptadas)</button>}
              {fixed && fixed.skipped.length > 0 && <ul className="text-xs text-gold-lum">{fixed.skipped.map((s) => <li key={s.findingId}>No aplicada: {s.reason}</li>)}</ul>}
            </div>
          )}

          {tab === "compare" && (
            <div className="space-y-2" data-testid="compare-pane">
              <p className="text-xs text-silver/70">Pegue un texto para compararlo contra {current ? "el original analizado" : "el editor"}.</p>
              <textarea className="field h-28 w-full" value={cmpB} onChange={(e) => setCmpB(e.target.value)} aria-label="Texto a comparar" />
              <button className="btn-ghost px-2 py-0.5 text-xs" onClick={() => setCmpB(blocksToText(htmlToBlocks(html())))}>Usar contenido del editor</button>
              {cmp && <p className="text-sm" data-testid="compare-result"><span className="text-valid">+{cmp.added}</span> · <span className="text-risk">−{cmp.removed}</span> palabras<br /><Diff segs={cmp.segments} /></p>}
            </div>
          )}

          {tab === "report" && (
            <div className="space-y-2 text-sm">
              {!current ? <p className="text-silver/70">Abra un documento analizado para exportar su reporte jurídico.</p> : <>
                <p>Reporte con SHA-256 del original, hallazgos, evidencias oficiales, correcciones aceptadas, agentes, limitaciones y aviso profesional.</p>
                <div className="flex gap-2"><button className="btn-gold px-3 py-1" onClick={() => exportReport("pdf")} data-testid="report-pdf">Reporte PDF</button><button className="btn-ghost px-3 py-1" onClick={() => exportReport("docx")} data-testid="report-docx">Reporte DOCX</button></div></>}
            </div>
          )}
        </main>

        {/* right: smart actions */}
        <aside className="stone max-h-[78vh] space-y-3 overflow-auto p-3 text-xs" aria-label="Acciones inteligentes" data-testid="actions">
          <p className="font-semibold text-gold-lum">Acciones inteligentes</p>
          {!current && <p className="text-silver/60">Abra un documento analizado (columna izquierda) para activar los agentes sobre su contenido.</p>}
          <div className="grid gap-1">
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current} onClick={() => setTab("diff")}>1 · Corregir redacción (AH TZ&apos;IB) — {diff.filter((d) => ["agreement-error", "repeated-word", "spelling"].includes(d.type) || !d.substantive).length} propuestas</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!!busy} onClick={improveSelection} data-testid="improve">2 · Mejorar claridad (modelo local, sobre la selección)</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current} onClick={() => { setTab("diff"); }}>3 · Revisar fundamento jurídico (KIN/HELIOS): {current?.analysis.references?.length ?? 0} referencias</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current}>4 · Contradicciones (X-RAY): {byAgent("xray").length}</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current}>5 · Riesgos (BALAM): {byAgent("balam").length}</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current} onClick={() => setTab("compare")}>7 · Comparar versiones</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current} onClick={loadCorrected}>9 · Generar documento corregido</button>
            <button className="btn-ghost px-2 py-1 text-left" disabled={!current} onClick={() => setTab("report")}>10 · Exportar reporte jurídico</button>
          </div>
          {current && (
            <section data-testid="summary">
              <p className="font-semibold text-gold-lum">6 · Resumen (determinista, no generativo)</p>
              <p>Índice orientativo {current.analysis.risk.index}/100 · {current.analysis.findings.length} hallazgos · modo {current.analysis.mode}.</p>
              <ul className="list-disc pl-4">{current.analysis.findings.slice(0, 4).map((f) => <li key={f.id}>[{f.severity}] {f.type}: {f.excerpt.slice(0, 50)}</li>)}</ul>
              <p className="mt-2 font-semibold text-gold-lum">8 · Evidencias</p>
              <ul className="list-disc pl-4">{(current.analysis.references ?? []).slice(0, 5).map((r, i) => <li key={i}>Art. {r.article} {r.law}: {r.status}</li>)}{!current.analysis.references?.length && <li>Sin referencias verificadas en este modo.</li>}</ul>
              <p className="mt-2 text-silver/60">Original SHA-256: <span className="break-all font-mono">{current.analysis.sha256}</span> (intacto)</p>
              {current.versions.length > 0 && <p className="text-silver/60">Versiones: {current.versions.map((v) => v.label).join(", ")}</p>}
              <button className="btn-ghost mt-1 px-2 py-0.5" onClick={() => { if (editor.current) { editor.current.innerHTML = blocksToHtml(textToBlocks(originalText)); onInput(); } }}>Restaurar texto original en el editor</button>
            </section>
          )}
          {readOnlyDemo && <p className="text-turquoise">Cuenta demo: las decisiones se guardan en su espacio aislado.</p>}
          {improve && (
            <section className="rounded border border-turquoise/40 p-2" data-testid="improve-result">
              <p className="font-semibold text-turquoise">Propuesta ({improve.model})</p>
              <p><Diff segs={compareDocs(improve.original, improve.rewrite).segments} /></p>
              <p className="text-silver/70">{improve.notes}</p>
              {!improve.ok && <p className="text-risk">Advertencia: cifras/fechas no coinciden con el original. Revise con cuidado.</p>}
              <div className="mt-1 flex gap-1"><button className="btn-gold px-2 py-0.5" onClick={() => { if (editor.current) { editor.current.innerHTML = sanitizeHtml(editor.current.innerHTML.replace(improve.original.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), () => improve.rewrite.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"))); onInput(); } setImprove(null); }}>Aceptar</button><button className="btn-ghost px-2 py-0.5" onClick={() => setImprove(null)}>Descartar</button></div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

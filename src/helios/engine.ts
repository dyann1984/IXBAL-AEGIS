import { createHash } from "node:crypto";
import type { Evidence } from "@/core/types";
import { tokenize } from "@/agents/helios";
import { loadLawText, normArticle, type ArticleIndex } from "./articles";
import { loadRegistry, matchLaw, type LawEntry } from "./registry";

export type ReferenceStatus =
  | "confirmed-nonexistent" // law found, text indexed, article number beyond the law's last article
  | "not-found" // searching the official registry found nothing (does NOT prove non-existence)
  | "pending" // source unreachable / could not be processed
  | "possibly-inapplicable" // exists, but jurisdiction/time/topic/derogation raise doubts
  | "supported"; // exists and the article text is consistent with the clause

export type Sources = {
  registry: () => Promise<{ entries: LawEntry[]; fetchedAt: string; sha256: string }>;
  law: (e: LawEntry) => Promise<ArticleIndex>;
};
export const officialSources = (signal?: AbortSignal): Sources => ({
  registry: () => loadRegistry({ signal }),
  law: (e) => loadLawText(e, { signal }),
});

// ---- 1. Query Decomposer ----
export type Query = { law: string; article: string; articleNum: number | null; topicTerms: string[] };
export function decompose(ref: { law: string; article: string }, clause: string): Query {
  // Remove only the citation itself (article token + capitalised law name), never the rest of the clause.
  const noCite = clause
    .replace(/art[íi]culos?\s+\d+(?:\s*(?:bis|ter|qu[aá]ter))?/gi, " ")
    .replace(/\b(?:del?|de\s+la)\s+(?:Ley|C[oó]digo|Constituci[oó]n|Reglamento)(?:\s+(?:[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*|del?|de\s+la|y))*/g, " ");
  const topicTerms = [...new Set(tokenize(noCite).filter((t) => t.length >= 5))].slice(0, 25);
  const n = parseInt(ref.article, 10);
  return { law: ref.law, article: normArticle(ref.article), articleNum: Number.isFinite(n) ? n : null, topicTerms };
}

export type RefContext = { jurisdictionHint: string; documentDates: string[]; clause: string };

export type RefVerdict = {
  status: ReferenceStatus;
  verification: "VERIFIED" | "NEEDS_REVIEW" | "UNSUPPORTED" | "CONFLICT";
  summary: string;
  evidence: Evidence[];
  notes: string[];
  uncertainty: "low" | "medium" | "high";
  sourceError?: string;
};

const EXCERPT = 700;

// ---- Evidence Ranker / Claim-Evidence Matcher (lexical proxy; semantic judge optional upstream) ----
export function pertinence(topicTerms: string[], articleText: string): number {
  if (!topicTerms.length) return 0;
  const a = new Set(tokenize(articleText));
  return topicTerms.filter((t) => a.has(t)).length / topicTerms.length;
}

// ---- Contradiction Detector (clause vs. article) ----
export function contradicts(clause: string, article: string): string | null {
  const c = clause.toLowerCase(), a = article.toLowerCase();
  if (/sin\s+previo\s+aviso|sin\s+notificaci[oó]n/.test(c) && /(previo\s+aviso|aviso\s+previo|notificaci[oó]n\s+previa|dar\s+aviso|aviso\s+por\s+escrito|notificar)/.test(a))
    return "La cláusula excluye el aviso previo, pero el artículo citado parece exigir aviso o notificación.";
  if (/(renuncia|sin\s+posibilidad\s+de\s+reclamaci)/.test(c) && /(irrenunciable|nulo|nula|no\s+producir[aá])/.test(a))
    return "La cláusula plantea una renuncia y el artículo citado menciona irrenunciabilidad o nulidad.";
  return null;
}

function mkEvidence(entry: LawEntry, law: ArticleIndex, article: string, text: string, fraction: string | undefined, derogated: boolean): Evidence {
  const h = createHash("sha256").update(text).digest("hex");
  return {
    id: `ev-${createHash("sha256").update(law.sha256 + article).digest("hex").slice(0, 10)}`,
    kind: "official-source", url: law.url, title: entry.title, authority: entry.authority,
    article, fraction, excerpt: text.slice(0, EXCERPT),
    location: `Artículo ${article} · ${entry.jurisdiction} · ${entry.hierarchy}`,
    publishedOn: entry.dofOriginal, retrievedAt: law.fetchedAt, jurisdiction: entry.jurisdiction,
    vigencia: derogated ? "derogado" : "vigente-segun-indice-oficial", sourceDocumentId: entry.abbr, contentSha256: h, hierarchy: entry.hierarchy,
    status: "VERIFIED", // the SOURCE TEXT was retrieved and hashed; whether it supports the claim is judged separately
  };
}

export async function verifyReference(ref: { law: string; article: string }, ctx: RefContext, src: Sources): Promise<RefVerdict> {
  const q = decompose(ref, ctx.clause);
  const notes: string[] = [];
  let reg;
  try { reg = await src.registry(); }
  catch (e) {
    return { status: "pending", verification: "NEEDS_REVIEW", summary: "No se pudo consultar el registro oficial (Cámara de Diputados); la referencia queda pendiente.", evidence: [], notes, uncertainty: "high", sourceError: e instanceof Error ? e.message : "error" };
  }
  const m = matchLaw(reg.entries, q.law);
  if (m.kind === "none") {
    return {
      status: "not-found", verification: "UNSUPPORTED",
      summary: `«${q.law}» no figura en el índice de leyes federales vigentes de la Cámara de Diputados (consultado ${reg.fetchedAt.slice(0, 10)}). Esto NO demuestra que no exista: puede ser local/estatal, abrogada, o estar mal escrita.`,
      evidence: [], notes, uncertainty: "high",
    };
  }
  if (m.kind === "possible") {
    return {
      status: "pending", verification: "NEEDS_REVIEW",
      summary: `«${q.law}» no coincide exactamente con ningún título oficial; el más cercano es «${m.entry.title}». Requiere confirmación humana.`,
      evidence: [], notes, uncertainty: "high",
    };
  }
  const entry = m.entry;
  let law: ArticleIndex;
  try { law = await src.law(entry); }
  catch (e) {
    return { status: "pending", verification: "NEEDS_REVIEW", summary: `La ley existe en el índice oficial, pero no se pudo recuperar su texto (${e instanceof Error ? e.message : "error"}).`, evidence: [], notes, uncertainty: "high", sourceError: e instanceof Error ? e.message : "error" };
  }
  const art = law.articles[q.article];
  const maxNum = Math.max(0, ...Object.keys(law.articles).map((k) => parseInt(k, 10)).filter(Number.isFinite));
  if (!art) {
    if (q.articleNum !== null && Object.keys(law.articles).length >= 5 && q.articleNum > maxNum) {
      return {
        status: "confirmed-nonexistent", verification: "UNSUPPORTED",
        summary: `El artículo ${ref.article} no existe en «${entry.title}»: su último artículo en el texto oficial consultado es el ${maxNum}.`,
        evidence: [mkEvidence(entry, law, String(maxNum), law.text.slice(law.articles[String(maxNum)]?.start ?? 0, (law.articles[String(maxNum)]?.start ?? 0) + 300).replace(/\s+/g, " ").trim(), undefined, false)], notes: [`Texto oficial: ${law.url} (SHA-256 ${law.sha256.slice(0, 12)}…, ${law.fetchedAt.slice(0, 10)}). Evidencia = último artículo del ordenamiento.`], uncertainty: "low",
      };
    }
    return { status: "pending", verification: "NEEDS_REVIEW", summary: `No se localizó el artículo ${ref.article} en el texto indexado de «${entry.title}» (puede ser un fallo de indexación). Requiere revisión humana.`, evidence: [], notes, uncertainty: "high" };
  }

  const text = law.text.slice(art.start, art.end).replace(/\s+/g, " ").trim();
  const evidence = mkEvidence(entry, law, ref.article, text, /\bfracci/i.test(ctx.clause) ? "fracción citada en el documento; no desglosada" : undefined, /\bse\s+deroga\b|\bderogad[oa]\b/i.test(text.slice(0, 160)));
  notes.push(`Evidencia ${evidence.id} · hash del fragmento ${evidence.contentSha256?.slice(0, 12)}… · DOF original ${entry.dofOriginal ?? "s/d"} · última reforma ${entry.lastReform ?? "s/d"} · vigencia: listada como vigente en el índice oficial (no se verificó la versión aplicable en la fecha del documento).`);

  let status: ReferenceStatus = "supported";
  let verification: RefVerdict["verification"] = "NEEDS_REVIEW";
  let uncertainty: RefVerdict["uncertainty"] = "medium";
  const issues: string[] = [];

  // Derogation
  if (/\bse\s+deroga\b|\bderogad[oa]\b/i.test(text.slice(0, 160))) { status = "possibly-inapplicable"; issues.push("El texto del artículo indica que está derogado."); }
  // Temporal validator
  const first = [...ctx.documentDates].sort()[0];
  if (first && entry.dofOriginal && first < entry.dofOriginal) { status = "possibly-inapplicable"; issues.push(`El documento (${first}) es anterior a la publicación original de la norma (${entry.dofOriginal}).`); }
  else if (first && entry.lastReform && first < entry.lastReform) notes.push(`Vigencia en la fecha del documento (${first}) NO determinada: el texto consultado corresponde a la reforma del ${entry.lastReform}.`);
  // Jurisdiction validator
  // "entidad por determinar" is KIN's placeholder for "unknown", not a local-jurisdiction signal.
  if (/ciudad de m[eé]xico|estado de|entidad|local|estatal/i.test(ctx.jurisdictionHint.replace(/entidad por determinar/gi, "")) &&entry.jurisdiction === "federal" && entry.hierarchy === "code") {
    status = status === "supported" ? "possibly-inapplicable" : status;
    issues.push("El documento sugiere jurisdicción local, pero el ordenamiento citado es federal: verificar aplicabilidad.");
  }
  // Contradiction detector
  const contra = contradicts(ctx.clause, text);
  if (contra) { verification = "CONFLICT"; status = "possibly-inapplicable"; issues.push(contra); }
  // Claim-evidence matcher (lexical proxy)
  const p = pertinence(q.topicTerms, text);
  notes.push(`Pertinencia léxica cláusula↔artículo: ${(p * 100).toFixed(0)}% de términos temáticos coinciden (indicador débil, no prueba).`);
  if (p < 0.1 && status === "supported") { status = "possibly-inapplicable"; issues.push("El contenido del artículo casi no comparte términos con la cláusula que lo invoca."); uncertainty = "high"; }
  else if (p >= 0.3 && status === "supported") uncertainty = "low";

  const summary = status === "supported"
    ? `El artículo ${ref.article} de «${entry.title}» existe en el texto oficial consultado y su contenido es compatible con la cláusula (verificación léxica; confirmar pertinencia jurídica).`
    : `El artículo ${ref.article} de «${entry.title}» existe, pero: ${issues.join(" ")}`;
  return { status, verification, summary, evidence: [evidence], notes, uncertainty };
}

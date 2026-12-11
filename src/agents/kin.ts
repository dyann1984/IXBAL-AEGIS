import { extractLegalRefs } from "@/core/patterns";
import type { Finding } from "@/core/types";
import { makeFinding, type Agent } from "./base";

/**
 * Titles of well-known Mexican federal legal instruments. This list ONLY answers
 * "is this a recognised instrument title?"; it is NOT a source for article text or vigencia.
 * Official lookup (DOF, Cámara de Diputados, SCJN) is not performed in MISSION 002.
 */
export const KNOWN_LAW_TITLES = [
  "constitución política de los estados unidos mexicanos", "código civil federal", "código de comercio",
  "código penal federal", "código federal de procedimientos civiles", "código nacional de procedimientos penales",
  "código nacional de procedimientos civiles y familiares", "código fiscal de la federación", "ley federal del trabajo",
  "ley federal de protección al consumidor", "ley de amparo", "ley general de sociedades mercantiles",
  "ley general de títulos y operaciones de crédito", "ley del impuesto sobre la renta", "ley del impuesto al valor agregado",
  "ley federal de protección de datos personales en posesión de los particulares", "ley agraria", "ley general de salud",
  "ley del seguro social", "ley federal de procedimiento administrativo", "ley de instituciones de crédito",
  "ley federal del derecho de autor", "ley federal de competencia económica", "ley de vivienda",
  "ley orgánica del poder judicial de la federación", "ley federal de transparencia y acceso a la información pública",
];

const STATE_CODE = /^c[oó]digo (civil|penal|de procedimientos (civiles|penales)|de comercio)\s+(para|del|de)\s+.+/i;

const norm = (s: string) => s.toLowerCase().normalize("NFC").replace(/\s+/g, " ").trim();

export function classifyLawTitle(title: string): "known-federal" | "state-code" | "unknown" {
  const t = norm(title);
  if (KNOWN_LAW_TITLES.some((k) => t === k || t.startsWith(k))) return "known-federal";
  if (STATE_CODE.test(t)) return "state-code";
  return "unknown";
}

/** KIN — legal references. Never claims VERIFIED: with no official source retrieved it abstains. */
export const kin: Agent = {
  id: "kin",
  specialty: "Referencias legales, jurisdicción y verificación de fundamentación",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    for (const f of doc.fragments) {
      for (const r of extractLegalRefs(f.text)) {
        const cls = classifyLawTitle(r.law);
        if (cls === "known-federal") continue; // recognised title; article/vigencia unverified (see limitation)
        const unknown = cls === "unknown";
        out.push(makeFinding("kin", f, r.index, r.end, {
          type: "legal-citation",
          severity: unknown ? "high" : "medium",
          verification: unknown ? "UNSUPPORTED" : "NEEDS_REVIEW",
          explanation: unknown
            ? `La disposición citada («${r.law}», artículo ${r.article}) no coincide con ningún ordenamiento reconocido en el catálogo local de KIN. No se pudo verificar en fuentes oficiales: puede ser un error o una cita inexistente. Requiere revisión humana.`
            : `Código estatal citado («${r.law}»). KIN no verificó su vigencia ni el contenido del artículo ${r.article}. Requiere revisión humana.`,
          evidence: [{
            kind: "document-text",
            excerpt: f.text.slice(r.index, r.end),
            location: `página ${f.page}, fragmento ${f.id}`,
            status: "VERIFIED",
          }],
          correction: null,
          uncertainty: "high",
          uncertaintyNote: "Sin consulta a fuentes oficiales (DOF, Cámara de Diputados, SCJN): KIN se abstiene de confirmar o descartar la cita.",
          requiresHumanReview: true,
        }));
      }
    }
    return out;
  },
};

export function detectJurisdiction(text: string): { jurisdiction: string; basis: string } {
  const t = text.toLowerCase();
  if (/(ciudad de m[eé]xico|cdmx)/.test(t)) return { jurisdiction: "México — Ciudad de México (indicio)", basis: "Menciona Ciudad de México" };
  if (/(estados unidos mexicanos|m\.n\.|pesos|rep[uú]blica mexicana|ley federal|c[oó]digo civil federal|\bm[eé]xico\b)/.test(t))
    return { jurisdiction: "México (indicio; entidad por determinar)", basis: "Menciona moneda/ordenamientos mexicanos" };
  return { jurisdiction: "No determinada", basis: "Sin indicios suficientes" };
}

import type { Finding } from "@/core/types";
import { makeFinding, type Agent } from "./base";

const SINGULAR: Record<string, string> = {
  obligan: "obliga", comprometen: "compromete", deben: "debe", renuncian: "renuncia", pagan: "paga", entregan: "entrega",
};
const ACCENTS: Record<string, string> = {
  articulo: "artículo", clausula: "cláusula", juridico: "jurídico", jurisdiccion: "jurisdicción",
  obligacion: "obligación", rescision: "rescisión", garantia: "garantía", clausulas: "cláusulas", articulos: "artículos",
};

/**
 * AH TZ'IB — writing. Only mechanical, meaning-preserving corrections (non-substantive).
 * It never touches names, amounts, dates or obligations.
 */
export const ahtzib: Agent = {
  id: "ahtzib",
  specialty: "Concordancia, ortografía básica y claridad de redacción",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    for (const f of doc.fragments) {
      // Subject-verb agreement: singular determiner + uppercase role + plural verb
      const agr = /\b(?:El|La|el|la)\s+([A-ZÁÉÍÓÚÑ]{4,})\s+(?:se\s+)?(obligan|comprometen|deben|renuncian|pagan|entregan)\b/g;
      let m: RegExpExecArray | null;
      while ((m = agr.exec(f.text))) {
        const verb = m[2];
        const vs = m.index + m[0].length - verb.length;
        out.push(makeFinding("ahtzib", f, m.index, m.index + m[0].length, {
          type: "agreement-error",
          changeKind: "grammatical",
          severity: "low",
          explanation: `Error de concordancia: el sujeto («${m[1]}») es singular y el verbo «${verb}» está en plural.`,
          correction: {
            proposed: SINGULAR[verb],
            rationale: "Concordancia gramatical sujeto-verbo; no altera obligaciones ni partes.",
            substantive: false,
            placeholder: false,
          },
          corrRange: [vs, vs + verb.length],
        }));
      }
      // Missing accents on a short, safe list of words
      const acc = new RegExp(`\\b(${Object.keys(ACCENTS).join("|")})\\b`, "g");
      while ((m = acc.exec(f.text))) {
        out.push(makeFinding("ahtzib", f, m.index, m.index + m[0].length, {
          type: "spelling",
          changeKind: "orthographic",
          severity: "low",
          explanation: `Falta tilde: «${m[1]}» → «${ACCENTS[m[1]]}».`,
          correction: { proposed: ACCENTS[m[1]], rationale: "Ortografía.", substantive: false, placeholder: false },
        }));
      }
      // Repeated words
      const rep = /\b([a-záéíóúñ]{3,})\s+\1\b/gi;
      while ((m = rep.exec(f.text))) {
        out.push(makeFinding("ahtzib", f, m.index, m.index + m[0].length, {
          type: "repeated-word",
          changeKind: "grammatical",
          severity: "low",
          explanation: `Palabra repetida: «${m[1]}».`,
          correction: { proposed: m[1], rationale: "Eliminar la repetición.", substantive: false, placeholder: false },
        }));
      }
    }
    return out;
  },
};

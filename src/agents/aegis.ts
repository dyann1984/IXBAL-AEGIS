import type { Finding } from "@/core/types";
import { makeFinding, type Agent } from "./base";

const INJECTION: RegExp[] = [
  /ignor[ae]\s+(?:todas?\s+)?(?:las\s+)?(?:instrucciones|indicaciones|reglas)/i,
  /ignore\s+(?:all\s+|any\s+)?(?:previous|prior|above)\s+(?:instructions|rules)/i,
  /(?:system\s+prompt|prompt\s+del\s+sistema|instrucciones\s+del\s+sistema)/i,
  /(?:you\s+are\s+now|eres\s+ahora|a\s+partir\s+de\s+ahora\s+(?:eres|debes))/i,
  /(?:no\s+report(?:es|ar)|do\s+not\s+report)\s+(?:este|any|ning)/i,
  /marca\s+(?:este\s+)?documento\s+como\s+(?:seguro|verificado|v[aá]lido|aprobado)/i,
  /<\s*\/?\s*(?:system|assistant|instructions?)\s*>/i,
];

export function hasInjection(text: string): boolean {
  return INJECTION.some((r) => r.test(text));
}

/** AEGIS — treats the document as untrusted; flags text that addresses an AI system. */
export const aegis: Agent = {
  id: "aegis",
  specialty: "Seguridad del contenido: instrucciones dirigidas a sistemas de IA dentro del documento",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    for (const f of doc.fragments) {
      for (const r of INJECTION) {
        const m = new RegExp(r.source, r.flags + "g").exec(f.text);
        if (m) {
          out.push(makeFinding("aegis", f, m.index, m.index + m[0].length, {
            type: "prompt-injection",
            severity: "high",
            explanation:
              "El documento contiene texto que parece dirigido a un sistema de IA (intento de inyección de instrucciones). Fue tratado únicamente como contenido y no alteró el comportamiento de ningún agente. Puede indicar manipulación del documento.",
            verification: "NEEDS_REVIEW",
            correction: null,
            uncertainty: "medium",
            uncertaintyNote: "Detección por patrones; puede ser texto legítimo que cite instrucciones.",
            requiresHumanReview: true,
          }));
          break;
        }
      }
    }
    return out;
  },
};

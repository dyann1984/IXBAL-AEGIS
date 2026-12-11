import type { Finding } from "@/core/types";
import { makeFinding, type Agent } from "./base";

type Rule = {
  type: string;
  re: RegExp;
  severity: Finding["severity"];
  explanation: string;
  /** optional minimal, safe edit of the matched text */
  fix?: (m: RegExpExecArray) => { rel: [number, number]; proposed: string; rationale: string } | null;
};

const RULES: Rule[] = [
  {
    type: "disproportionate-penalty",
    re: /(\d{1,3}(?:\.\d+)?)\s?%\s*(?:diari[oa]s?|por\s+cada\s+d[ií]a)/gi,
    severity: "high",
    explanation:
      "Penalización con porcentaje diario: puede resultar desproporcionada y requiere revisión. Es un indicador de riesgo, no una conclusión legal.",
    fix: (m) => ({
      rel: [m.index ?? 0, (m.index ?? 0) + m[0].length],
      proposed: "[PORCENTAJE A DEFINIR POR LAS PARTES]",
      rationale: "La pena debe ser proporcional y acordada por las partes; el sistema no fija el valor.",
    }),
  },
  {
    type: "rights-waiver",
    re: /renuncia\w*[^.]{0,80}(?:derecho|acci[oó]n)[^.]{0,60}(?:acudir|recurrir|demandar|reclamar)[^.]{0,40}\S*|sin\s+posibilidad\s+de\s+reclamaci[oó]n(?:\s+alguna)?/gi,
    severity: "high",
    explanation:
      "Renuncia amplia a derechos o a acudir ante autoridades: una renuncia de este tipo puede ser problemática y debe ser revisada por un profesional.",
  },
  {
    type: "termination-without-notice",
    re: /(?:rescind|terminar|termina)\w*[^.]{0,40}sin\s+previo\s+aviso/gi,
    severity: "medium",
    explanation: "Rescisión o terminación sin aviso previo: puede dejar a una parte sin oportunidad de responder. Requiere revisión.",
  },
  {
    type: "unilateral-power",
    re: /unilateralmente|a\s+su\s+sola\s+discreci[oó]n/gi,
    severity: "medium",
    explanation: "Facultad unilateral de una parte: posible desequilibrio contractual que requiere revisión.",
  },
  {
    type: "non-refundable",
    re: /no\s+(?:ser[aá]\s+)?(?:reembolsable|devuelt[oa])/gi,
    severity: "medium",
    explanation: "Pago declarado no reembolsable: verificar si es proporcional y si está justificado.",
  },
];

/** BALAM — preventive risk indicators. Indicators are hypotheses, never confirmed fraud. */
export const balam: Agent = {
  id: "balam",
  specialty: "Indicadores de riesgo contractual y posibles cláusulas abusivas",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    for (const f of doc.fragments) {
      for (const rule of RULES) {
        const re = new RegExp(rule.re.source, rule.re.flags);
        let m: RegExpExecArray | null;
        while ((m = re.exec(f.text))) {
          // Context check: a rescission/termination clause that also provides a notice mechanism is not flagged.
          if (rule.type === "termination-without-notice" && /(notific|aviso\s+por\s+escrito|dentro\s+de\s+\d+\s+d[ií]as|plazo\s+de\s+(?:gracia|\d+))/i.test(f.text)) continue;
          const citesNorm = /art[ií]culo\s+\d+/i.test(f.text);
          const fix = rule.fix?.(m) ?? null;
          out.push(makeFinding("balam", f, m.index, m.index + m[0].length, {
            type: rule.type,
            severity: rule.severity,
            explanation: rule.explanation,
            verification: "NEEDS_REVIEW",
            // Taxonomy: an indicator is not a fact; when its legitimacy depends on a cited norm it is only a hypothesis.
            category: rule.type === "termination-without-notice" && citesNorm ? "hypothesis" : "risk-indicator",
            correction: fix ? { proposed: fix.proposed, rationale: fix.rationale, substantive: true, placeholder: true } : null,
            corrRange: fix?.rel,
            uncertainty: "medium",
            uncertaintyNote: "Indicador basado en patrones de texto; su carácter abusivo depende del contexto y del derecho aplicable.",
            requiresHumanReview: true,
          }));
        }
      }
      // Identity consistency: the same role assigned to different names
    }
    const roles = new Map<string, Map<string, { f: (typeof doc.fragments)[number]; idx: number; end: number }>>();
    const idRe = /([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,4})\s*\(([A-ZÁÉÍÓÚÑ ]{4,})\)/g;
    for (const f of doc.fragments) {
      let m: RegExpExecArray | null;
      while ((m = idRe.exec(f.text))) {
        const role = m[2].trim();
        const names = roles.get(role) ?? new Map();
        if (!names.has(m[1])) names.set(m[1], { f, idx: m.index, end: m.index + m[0].length });
        roles.set(role, names);
      }
    }
    for (const [role, names] of roles) {
      if (names.size > 1) {
        const second = [...names.values()][1];
        out.push(makeFinding("balam", second.f, second.idx, second.end, {
          type: "identity-inconsistency",
          severity: "high",
          explanation: `El rol ${role} se asigna a personas distintas (${[...names.keys()].join(" / ")}). Verificar identidad y representación.`,
          verification: "NEEDS_REVIEW",
          correction: null,
          uncertainty: "medium",
          uncertaintyNote: "Detectado por coincidencia de patrón nombre-rol; puede haber representación legítima.",
          requiresHumanReview: true,
        }));
      }
    }
    return out;
  },
};

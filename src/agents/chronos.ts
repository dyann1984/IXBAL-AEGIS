import { extractDates, monthsBetween } from "@/core/patterns";
import type { Finding, Fragment } from "@/core/types";
import { makeFinding, type Agent } from "./base";

export type EventRole =
  | "execution" | "signing" | "notification" | "start" | "delivery" | "payment" | "hearing" | "deadline" | "resolution"
  | "term-start" | "term-end" | "mention";
export type TimelineEvent = { iso: string; raw: string; page: number; fragmentId: string; role: string };

const KEYWORDS: [EventRole, RegExp][] = [
  ["execution", /(celebrad|otorgad|expedid|se celebra)/g],
  ["signing", /(firmad|suscrit|\bfirma\b)/g],
  ["notification", /(notificad|notificaci[oó]n|se notific)/g],
  ["delivery", /(entrega|entregar|entregar[aá])/g],
  ["payment", /(\bpago\b|pagad|pagar[aá]|abonar|liquidar)/g],
  ["hearing", /(audiencia|comparecencia|comparecer)/g],
  ["resolution", /(resuelv|sentencia|resoluci[oó]n|se dicta)/g],
  ["start", /(a partir del?|inicio|entrar[aá] en vigor|surtir[aá] efectos|desde el)/g],
];

/** Role of a date from the NEAREST keyword before it (within 70 chars). */
export function roleOf(text: string, index: number): EventRole {
  const ctx = text.slice(Math.max(0, index - 70), index).toLowerCase();
  if (/\bdel\s*$/.test(ctx)) return "term-start";
  if (/\bal\s*$/.test(ctx)) return "term-end";
  let best: { role: EventRole; at: number } | null = null;
  for (const [role, re] of KEYWORDS) {
    for (const m of ctx.matchAll(re)) if (!best || m.index! > best.at) best = { role, at: m.index! };
  }
  if (best) return best.role;
  if (/(vence|vencimiento|a m[aá]s tardar|fecha l[ií]mite)/.test(ctx)) return "deadline";
  return "mention";
}

/** Chronological extraction used by CHRONOS and by the timeline UI. */
export function buildTimeline(frags: Fragment[]): TimelineEvent[] {
  const ev: TimelineEvent[] = [];
  for (const f of frags) for (const d of extractDates(f.text)) ev.push({ iso: d.iso, raw: d.raw, page: f.page, fragmentId: f.id, role: roleOf(f.text, d.index) });
  return ev.sort((a, b) => a.iso.localeCompare(b.iso));
}

const RETRO = /(retroactiv|surtir[aá]\s+efectos\s+desde|con\s+efectos\s+(?:a\s+partir|desde))/i;

/** Ordering constraints: `before` should not come after `after`. Violations may still be legitimate (retroactivity). */
const CONSTRAINTS: { before: EventRole; after: EventRole; type: string; sev: Finding["severity"]; label: (a: string, b: string) => string }[] = [
  { before: "execution", after: "signing", type: "signing-before-execution", sev: "high", label: (a, b) => `La fecha de firma (${b}) es anterior a la fecha de celebración (${a}).` },
  { before: "execution", after: "delivery", type: "delivery-before-execution", sev: "medium", label: (a, b) => `La entrega (${b}) se fija antes de la celebración del acuerdo (${a}).` },
  { before: "execution", after: "payment", type: "payment-before-execution", sev: "medium", label: (a, b) => `El pago (${b}) se ubica antes de la celebración (${a}).` },
  { before: "execution", after: "term-start", type: "obligation-before-birth", sev: "medium", label: (a, b) => `Las obligaciones inician (${b}) antes de la celebración (${a}).` },
  { before: "notification", after: "hearing", type: "hearing-before-notification", sev: "high", label: (a, b) => `La audiencia (${b}) es anterior a la notificación (${a}).` },
  { before: "hearing", after: "resolution", type: "resolution-before-hearing", sev: "medium", label: (a, b) => `La resolución (${b}) es anterior a la audiencia (${a}).` },
  { before: "execution", after: "deadline", type: "deadline-before-execution", sev: "medium", label: (a, b) => `El vencimiento (${b}) es anterior a la celebración (${a}).` },
];

type Ev = { role: EventRole; iso: string; f: Fragment; idx: number; end: number };

/** CHRONOS — temporal event graph. Preliminary: it flags incompatible sequences, never definitive legal deadlines. */
export const chronos: Agent = {
  id: "chronos",
  specialty: "Grafo temporal: secuencias incompatibles, duraciones y fechas contradictorias",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    const events: Ev[] = [];
    for (const f of doc.fragments) {
      for (const d of extractDates(f.text)) events.push({ role: roleOf(f.text, d.index), iso: d.iso, f, idx: d.index, end: d.end });

      // Duration vs date range inside the same fragment
      const term = /plazo\s+de\s+(\d{1,3})\s+(mes(?:es)?|a[ñn]os?)/i.exec(f.text);
      const ds = extractDates(f.text);
      if (term && ds.length >= 2) {
        const [a, b] = [ds[0], ds[1]];
        const stated = /a[ñn]o/i.test(term[2]) ? +term[1] * 12 : +term[1];
        if (b.iso < a.iso) {
          out.push(makeFinding("chronos", f, b.index, b.end, {
            type: "date-order", severity: "high", correction: null,
            explanation: `La fecha final (${b.raw}) es anterior a la fecha de inicio (${a.raw}).`,
          }));
        } else {
          const real = monthsBetween(a.iso, b.iso);
          if (real !== stated) {
            out.push(makeFinding("chronos", f, term.index, b.end, {
              type: "term-date-mismatch", severity: "high", correction: null,
              explanation: `El texto indica un plazo de ${stated} meses, pero las fechas ${a.raw} a ${b.raw} abarcan ${real} meses. Debe confirmarse cuál es correcto.`,
            }));
          }
        }
      }
    }

    const fullText = doc.fragments.map((f) => f.text).join("\n");
    const retro = RETRO.test(fullText);
    for (const c of CONSTRAINTS) {
      const a = events.find((e) => e.role === c.before);
      if (!a) continue;
      for (const b of events.filter((e) => e.role === c.after)) {
        if (b.iso >= a.iso) continue;
        const aRaw = a.f.text.slice(a.idx, a.end), bRaw = b.f.text.slice(b.idx, b.end);
        const caveat = retro && c.type !== "signing-before-execution";
        out.push(makeFinding("chronos", b.f, b.idx, b.end, {
          type: c.type,
          severity: caveat ? "low" : c.sev,
          category: caveat ? "hypothesis" : "verifiable-fact",
          verification: caveat ? "NEEDS_REVIEW" : undefined,
          explanation: c.label(aRaw, bRaw) + (caveat
            ? " El documento contiene lenguaje de efectos retroactivos, por lo que esta secuencia podría ser intencional; no se califica como error."
            : " La secuencia es cronológicamente incompatible; que constituya un error jurídico depende del acuerdo (p. ej., efectos retroactivos) y requiere revisión humana."),
          uncertainty: caveat ? "high" : "medium",
          uncertaintyNote: "El orden de fechas es un hecho verificable del texto; su relevancia jurídica no lo es.",
          requiresHumanReview: true,
          correction: null,
        }));
      }
    }
    return out;
  },
};

/**
 * Legal deadline computation. No verified computation rules are loaded in this version, so it ALWAYS abstains
 * with the list of inputs/rules that would be required; it never returns a definitive date.
 */
export function computeLegalDeadline(input: { jurisdiction?: string; matter?: string; notificationDate?: string; days?: number; ruleId?: string }) {
  const missing: string[] = [];
  if (!input.jurisdiction) missing.push("jurisdicción");
  if (!input.matter) missing.push("materia");
  if (!input.notificationDate) missing.push("fecha de notificación (evento inicial)");
  if (!input.days) missing.push("número de días del plazo");
  missing.push("regla de cómputo verificada (hábiles/naturales, inicio del cómputo)", "calendario verificado de días inhábiles de la autoridad");
  return { status: "abstained" as const, definitiveDate: null, missing, note: "Cálculo provisional no emitido: faltan reglas verificadas. Consulte a un profesional." };
}

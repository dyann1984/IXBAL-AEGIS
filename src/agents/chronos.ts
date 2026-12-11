import { extractDates, monthsBetween } from "@/core/patterns";
import type { Finding, Fragment } from "@/core/types";
import { makeFinding, type Agent } from "./base";

export type TimelineEvent = { iso: string; raw: string; page: number; fragmentId: string; role: string };

function roleOf(text: string, index: number): string {
  const ctx = text.slice(Math.max(0, index - 40), index).toLowerCase();
  if (/(celebrad|otorgad|expedid)/.test(ctx)) return "execution";
  if (/(firmad|suscrit)/.test(ctx)) return "signing";
  if (/(vence|vencimiento|vigencia hasta|a más tardar|fecha límite)/.test(ctx)) return "deadline";
  if (/\bdel\s*$/.test(ctx)) return "term-start";
  if (/\bal\s*$/.test(ctx)) return "term-end";
  return "mention";
}

/** Chronological extraction used by CHRONOS and by the timeline UI. */
export function buildTimeline(frags: Fragment[]): TimelineEvent[] {
  const ev: TimelineEvent[] = [];
  for (const f of frags) {
    for (const d of extractDates(f.text)) ev.push({ iso: d.iso, raw: d.raw, page: f.page, fragmentId: f.id, role: roleOf(f.text, d.index) });
  }
  return ev.sort((a, b) => a.iso.localeCompare(b.iso));
}

/** CHRONOS — legal time engine (preliminary: never computes definitive legal deadlines). */
export const chronos: Agent = {
  id: "chronos",
  specialty: "Fechas, orden cronológico y contradicciones temporales",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    const roleDates: { role: string; iso: string; f: Fragment; idx: number; end: number }[] = [];
    for (const f of doc.fragments) {
      for (const d of extractDates(f.text)) roleDates.push({ role: roleOf(f.text, d.index), iso: d.iso, f, idx: d.index, end: d.end });

      // Term length vs date range, in the same fragment
      const term = /plazo\s+de\s+(\d{1,3})\s+(mes(?:es)?|a[ñn]os?)/i.exec(f.text);
      const ds = extractDates(f.text);
      if (term && ds.length >= 2) {
        const [a, b] = [ds[0], ds[1]];
        const stated = /a[ñn]o/i.test(term[2]) ? +term[1] * 12 : +term[1];
        if (b.iso < a.iso) {
          out.push(makeFinding("chronos", f, b.index, b.end, {
            type: "date-order",
            severity: "high",
            explanation: `La fecha final (${b.raw}) es anterior a la fecha de inicio (${a.raw}).`,
            correction: null,
          }));
        } else {
          const real = monthsBetween(a.iso, b.iso);
          if (real !== stated) {
            out.push(makeFinding("chronos", f, term.index, b.end, {
              type: "term-date-mismatch",
              severity: "high",
              explanation: `El texto indica un plazo de ${stated} meses, pero las fechas ${a.raw} a ${b.raw} abarcan ${real} meses. Debe confirmarse cuál es correcto.`,
              correction: null,
            }));
          }
        }
      }
    }
    const exec = roleDates.find((d) => d.role === "execution");
    const sign = roleDates.find((d) => d.role === "signing");
    if (exec && sign && sign.iso < exec.iso) {
      out.push(makeFinding("chronos", sign.f, sign.idx, sign.end, {
        type: "signing-before-execution",
        severity: "high",
        explanation: `La fecha de firma (${sign.f.text.slice(sign.idx, sign.end)}) es anterior a la fecha de celebración (${exec.f.text.slice(exec.idx, exec.end)}).`,
        correction: null,
      }));
    }
    return out;
  },
};

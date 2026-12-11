import { extractAmounts } from "@/core/patterns";
import { ORDINALS } from "@/core/segment";
import type { Finding } from "@/core/types";
import { fmtMoney, makeFinding, type Agent } from "./base";

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const KEYWORDS = ["renta", "depósito", "deposito", "precio", "honorarios", "monto", "capital", "salario"];

/** X-RAY — document intelligence: internal contradictions, numbering, incomplete fields. */
export const xray: Agent = {
  id: "xray",
  specialty: "Contradicciones, numeración, campos incompletos y referencias cruzadas",
  method: "deterministic",
  run({ doc }) {
    const out: Finding[] = [];
    const frags = doc.fragments;

    // 1) Written vs numeric amount
    for (const f of frags) {
      for (const a of extractAmounts(f.text)) {
        if (a.words && a.words.value !== null && Math.abs(a.words.value - a.value) > 0.005) {
          out.push(makeFinding("xray", f, a.index, a.end, {
            type: "amount-mismatch",
            severity: "high",
            explanation: `La cantidad en número (${fmtMoney(a.value)}) no coincide con la cantidad en letra (${fmtMoney(a.words.value)}). Debe aclararse cuál prevalece.`,
            correction: null,
          }));
        }
      }
    }

    // 2) Same concept with different amounts across the document
    const byKey = new Map<string, { f: (typeof frags)[number]; value: number; idx: number; end: number }[]>();
    for (const f of frags) {
      for (const a of extractAmounts(f.text)) {
        const before = f.text.slice(Math.max(0, a.index - 45), a.index).toLowerCase();
        const k = KEYWORDS.find((kw) => before.includes(kw));
        if (!k) continue;
        const key = k === "deposito" ? "depósito" : k;
        byKey.set(key, [...(byKey.get(key) ?? []), { f, value: a.value, idx: a.index, end: a.end }]);
      }
    }
    for (const [k, list] of byKey) {
      const distinct = new Set(list.map((x) => x.value));
      if (distinct.size > 1) {
        const later = list.slice(1).find((x) => x.value !== list[0].value)!;
        out.push(makeFinding("xray", later.f, later.idx, later.end, {
          type: "amount-conflict",
          severity: "high",
          explanation: `El concepto «${k}» aparece con montos distintos en el documento (${[...distinct].map(fmtMoney).join(" y ")}).`,
          correction: null,
        }));
      }
    }

    // 3) Incomplete fields (blank lines / placeholders)
    for (const f of frags) {
      const re = /_{3,}|\[\s*\]|\.{6,}/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(f.text))) {
        out.push(makeFinding("xray", f, m.index, m.index + m[0].length, {
          type: "incomplete-field",
          severity: "medium",
          explanation: "Campo en blanco: el documento no contiene el dato requerido. No puede inferirse; debe completarlo una persona.",
          correction: {
            proposed: "[COMPLETAR]",
            rationale: "Marcador explícito para que el responsable capture el dato. No se inventa ningún valor.",
            substantive: true,
            placeholder: true,
          },
        }));
      }
    }

    // 4) Clause numbering gaps / duplicates
    const clauses = frags.filter((f) => f.kind === "clause" && f.label);
    if (clauses.length >= 2) {
      let prev = -1;
      for (const c of clauses) {
        const idx = ORDINALS.indexOf(c.label!);
        if (prev >= 0 && idx !== prev + 1) {
          out.push(makeFinding("xray", c, 0, c.label!.length, {
            type: "numbering-error",
            severity: "medium",
            explanation: idx === prev
              ? `La cláusula ${c.label} aparece repetida.`
              : `Numeración irregular: después de ${ORDINALS[prev]} sigue ${c.label}.`,
            correction: null,
          }));
        }
        if (idx >= 0) prev = idx;
      }
    }

    // 5) Duplicate clauses (same text)
    const seen = new Map<string, string>();
    for (const f of frags) {
      if (f.kind !== "clause") continue;
      const body = norm(f.text.replace(/^[^.:\-–—]+[.:\-–—]/, ""));
      if (body.length < 40) continue;
      if (seen.has(body)) {
        out.push(makeFinding("xray", f, 0, Math.min(f.text.length, 80), {
          type: "duplicate-clause",
          severity: "low",
          explanation: "El contenido de esta cláusula repite el de otra anterior.",
          correction: null,
        }));
      } else seen.set(body, f.id);
    }

    // 5b) Annexes mentioned but not included in the document
    const annexRef = /\bAnexo\s+([A-Z0-9]{1,3})\b/g;
    const annexHeads = new Set(frags.filter((f) => /^ANEXO\s+[A-Z0-9]{1,3}\b/.test(f.text)).map((f) => /^ANEXO\s+([A-Z0-9]{1,3})/.exec(f.text)![1]));
    const reported = new Set<string>();
    for (const f of frags) {
      let am: RegExpExecArray | null;
      while ((am = annexRef.exec(f.text))) {
        if (annexHeads.has(am[1]) || reported.has(am[1])) continue;
        reported.add(am[1]);
        out.push(makeFinding("xray", f, am.index, am.index + am[0].length, {
          type: "missing-annex", severity: "medium", verification: "NEEDS_REVIEW", requiresHumanReview: true,
          explanation: `Se menciona el Anexo ${am[1]}, pero no aparece en el documento analizado. Puede entregarse por separado; verifique que exista y coincida.`,
          correction: null, uncertainty: "medium",
        }));
      }
    }

    // 6) Broken cross references
    const labels = new Set(clauses.map((c) => c.label));
    if (labels.size) {
      const re = new RegExp(`cl[áa]usula\\s+(${ORDINALS.join("|")})`, "gi");
      for (const f of frags) {
        let m: RegExpExecArray | null;
        while ((m = re.exec(f.text))) {
          if (!labels.has(m[1].toUpperCase())) {
            out.push(makeFinding("xray", f, m.index, m.index + m[0].length, {
              type: "broken-cross-reference",
              severity: "medium",
              explanation: `Se remite a la cláusula ${m[1].toUpperCase()}, que no existe en el documento.`,
              correction: null,
            }));
          }
        }
      }
    }
    return out;
  },
};

import { createHash } from "node:crypto";
import type { Fragment, Page } from "./types";

export const ORDINALS = [
  "PRIMERA", "SEGUNDA", "TERCERA", "CUARTA", "QUINTA", "SEXTA", "SÉPTIMA", "OCTAVA", "NOVENA", "DÉCIMA",
  "DÉCIMA PRIMERA", "DÉCIMA SEGUNDA", "DÉCIMA TERCERA", "DÉCIMA CUARTA", "DÉCIMA QUINTA",
  "DÉCIMA SEXTA", "DÉCIMA SÉPTIMA", "DÉCIMA OCTAVA", "DÉCIMA NOVENA", "VIGÉSIMA",
];

const CLAUSE_RE = new RegExp(`^\\s*(${[...ORDINALS].sort((a, b) => b.length - a.length).join("|")})\\s*[.:\\-–—]`, "i");

export function stableFragmentId(page: number, index: number, text: string): string {
  return "f-" + createHash("sha256").update(`${page}|${index}|${text}`).digest("hex").slice(0, 10);
}

/** Split page text into addressable fragments (blank-line separated blocks), keeping exact offsets. */
export function segmentPage(page: Page): Fragment[] {
  const out: Fragment[] = [];
  const re = /[^\n]+(?:\n(?!\s*\n)[^\n]*)*/g; // blocks separated by blank lines
  let m: RegExpExecArray | null;
  let index = 0;
  while ((m = re.exec(page.text))) {
    const raw = m[0];
    const text = raw.trimEnd();
    if (!text.trim()) continue;
    const lead = raw.length - raw.trimStart().length;
    const start = m.index + lead;
    const body = text.trimStart();
    const clause = CLAUSE_RE.exec(body);
    const letters = body.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
    const isHeading =
      !clause && body.length < 90 && letters.length > 3 && letters === letters.toUpperCase() && !body.includes("|");
    const isTableRow = body.includes("|") || /\t/.test(body);
    out.push({
      id: stableFragmentId(page.number, index, body),
      page: page.number,
      index,
      kind: clause ? "clause" : isHeading ? "heading" : isTableRow ? "table-row" : "paragraph",
      label: clause ? clause[1].toUpperCase() : undefined,
      text: body,
      start,
      end: start + body.length,
    });
    index++;
  }
  return out;
}

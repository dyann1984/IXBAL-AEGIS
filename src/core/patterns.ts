/** Deterministic pattern extractors shared by agents: dates, amounts, legal references. */

const MONTHS: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8,
  septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
};

export type DateHit = { raw: string; iso: string; index: number; end: number };

export function extractDates(text: string): DateHit[] {
  const out: DateHit[] = [];
  const long = /\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de(?:l)?\s+(\d{4})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = long.exec(text))) {
    const iso = toIso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
    if (iso) out.push({ raw: m[0], iso, index: m.index, end: m.index + m[0].length });
  }
  const num = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g; // dd/mm/yyyy (Mexican convention)
  while ((m = num.exec(text))) {
    const iso = toIso(+m[3], +m[2], +m[1]);
    if (iso) out.push({ raw: m[0], iso, index: m.index, end: m.index + m[0].length });
  }
  const isoRe = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((m = isoRe.exec(text))) {
    const iso = toIso(+m[1], +m[2], +m[3]);
    if (iso) out.push({ raw: m[0], iso, index: m.index, end: m.index + m[0].length });
  }
  return out.sort((a, b) => a.index - b.index);
}

function toIso(y: number, mo: number, d: number): string | null {
  if (!mo || y < 1900 || y > 2200) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

export function monthsBetween(aIso: string, bIso: string): number {
  const a = new Date(aIso + "T00:00:00Z"), b = new Date(bIso + "T00:00:00Z");
  // inclusive range: 1 Apr .. 31 Jan => 10 months
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  const next = new Date(b.getTime() + 86400000);
  if (next.getUTCDate() === 1) months += 1; // b is last day of month
  else if (b.getUTCDate() >= a.getUTCDate()) months += 0;
  return months;
}

// ---- Spanish number words ----
const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22,
  veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500,
  seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
};
const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Parse Spanish number words (up to millions). Returns null if any token is not understood. */
export function wordsToNumber(phrase: string): number | null {
  const tokens = strip(phrase).replace(/\by\b/g, " ").split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  let total = 0, current = 0;
  for (const t of tokens) {
    if (t === "mil") { total += (current || 1) * 1000; current = 0; }
    else if (t === "millon" || t === "millones") { total += (current || 1) * 1_000_000; current = 0; }
    else if (t in UNITS) current += UNITS[t];
    else return null;
  }
  return total + current;
}

export type AmountHit = { raw: string; value: number; index: number; end: number; words?: { text: string; value: number | null } };

/** "$8,500.00 (ocho mil pesos 00/100 M.N.)" -> numeric value plus optional written value. */
export function extractAmounts(text: string): AmountHit[] {
  const out: AmountHit[] = [];
  const re = /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*\(([^)]{3,160})\))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const value = Number(m[1].replace(/,/g, ""));
    const hit: AmountHit = { raw: m[0], value, index: m.index, end: m.index + m[0].length };
    if (m[2]) {
      const wordsPart = m[2].replace(/\d+\/100.*$/i, "").replace(/\b(pesos?|m\.?\s?n\.?|moneda nacional)\b/gi, "").replace(/[.,]/g, " ").trim();
      const cents = /(\d{1,2})\/100/.exec(m[2]);
      let wv = wordsToNumber(wordsPart);
      if (wv !== null && cents) wv += Number(cents[1]) / 100;
      hit.words = { text: m[2], value: wv };
    }
    out.push(hit);
  }
  return out;
}

export type LegalRef = { raw: string; article: string; law: string; index: number; end: number };

/** "artículo 9999 de la Ley Imaginaria de Arrendamientos" -> article + law title. */
export function extractLegalRefs(text: string): LegalRef[] {
  const out: LegalRef[] = [];
  const re = /\bart(?:[ií]culos?|\.)\s*(\d+(?:\s*(?:Bis|Ter|Quáter))?(?:[-–]\w)?)\s*(?:,\s*)?(?:fracci[oó]n\s+[IVXLC]+\s*)?(?:de\s+la|de\s+los|de\s+las|del|de)\s+((?:[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*|(?:del|de|la|los|las|y|para|en)(?![\wáéíóúñ]))(?:\s+(?:[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*|(?:del|de|la|los|las|y|para|en)(?![\wáéíóúñ]))){0,9})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    // trim trailing lowercase connectors
    const law = m[2].replace(/(\s+(de|del|la|los|las|y|para|en))+$/i, "").trim();
    out.push({ raw: m[0].slice(0, m[0].length - (m[2].length - law.length)), article: m[1], law, index: m.index, end: m.index + m[0].length - (m[2].length - law.length) });
  }
  return out;
}

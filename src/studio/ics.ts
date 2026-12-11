import { createHash } from "node:crypto";
import type { Analysis } from "@/core/types";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545 line folding at 75 octets (approximated by chars; ASCII-safe because we escape accents out of the folding boundary risk). */
const fold = (line: string) => { const out: string[] = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
const ymd = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ""); };

export const ICS_DISCLAIMER = "FECHA DOCUMENTAL detectada por CHRONOS en el texto. NO es un plazo jurídico verificado (PROVISIONAL): confirme con un profesional.";

/** One all-day VEVENT per date found in the analysed documents. Every event is labelled provisional. */
export function buildIcs(analyses: Analysis[], now = new Date()): string {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//IXBAL AEGIS//CHRONOS//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:IXBAL AEGIS - CHRONOS (provisional)"];
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  for (const a of analyses) {
    for (const e of a.timeline) {
      const uid = createHash("sha1").update(`${a.id}|${e.iso}|${e.fragmentId}|${e.raw}`).digest("hex").slice(0, 20) + "@ixbal-aegis";
      L.push("BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(e.iso)}`, `DTEND;VALUE=DATE:${nextDay(e.iso)}`,
        fold(`SUMMARY:${esc(`[Provisional] ${e.role ?? "fecha"}: ${e.raw}`)}`),
        fold(`DESCRIPTION:${esc(`Documento: ${a.documentName} (pág. ${e.page}). ${ICS_DISCLAIMER}`)}`),
        "STATUS:TENTATIVE", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P1D", fold(`DESCRIPTION:${esc("Fecha documental (provisional)")}`), "END:VALARM", "END:VEVENT");
    }
  }
  L.push("END:VCALENDAR");
  return L.join("\r\n") + "\r\n";
}

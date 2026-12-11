import type { Analysis, Finding } from "./types";

export type DecisionMap = Record<string, { approval: "accepted" | "rejected"; editedText?: string }>;

export type AppliedChange = { findingId: string; page: number; from: string; to: string; edited: boolean; substantive: boolean };

/**
 * Builds a corrected text from the ORIGINAL pages and the human-accepted corrections.
 * The input analysis is never mutated. Only findings with decision "accepted" are applied;
 * a correction whose range no longer matches the original text, or that overlaps another, is skipped (reported).
 */
export function applyCorrections(a: Analysis, decisions: DecisionMap) {
  const applied: AppliedChange[] = [];
  const skipped: { findingId: string; reason: string }[] = [];
  const pages = a.document.pages.map((p) => {
    let text = p.text;
    const items = a.findings
      .filter((f) => f.page === p.number && f.correction && decisions[f.id]?.approval === "accepted")
      .sort((x, y) => y.correction!.replaceStart - x.correction!.replaceStart);
    let lowestStart = Infinity;
    for (const f of items) {
      const c = f.correction!;
      const to = (decisions[f.id].editedText ?? c.proposed).slice(0, 2000);
      if (p.text.slice(c.replaceStart, c.replaceEnd) !== c.original) { skipped.push({ findingId: f.id, reason: "El texto original ya no coincide." }); continue; }
      if (c.replaceEnd > lowestStart) { skipped.push({ findingId: f.id, reason: "Se solapa con otra corrección aceptada." }); continue; }
      if (c.placeholder && decisions[f.id].editedText === undefined) {
        // A placeholder must be completed/edited by a human before it is allowed into the corrected version.
        skipped.push({ findingId: f.id, reason: "Es un marcador: edite la propuesta antes de aceptarla." });
        continue;
      }
      text = text.slice(0, c.replaceStart) + to + text.slice(c.replaceEnd);
      lowestStart = c.replaceStart;
      applied.push({ findingId: f.id, page: p.number, from: c.original, to, edited: decisions[f.id].editedText !== undefined, substantive: c.substantive });
    }
    return { number: p.number, text };
  });
  return { pages, applied, skipped, text: pages.map((p) => p.text).join("\n\n") };
}

export function approvalOf(f: Finding, d: DecisionMap): "pending" | "accepted" | "rejected" {
  return d[f.id]?.approval ?? "pending";
}

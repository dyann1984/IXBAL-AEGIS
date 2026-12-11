/** Neutral document model shared by the editor, DOCX/PDF exporters and the report builder. Pure (no DOM), runs in browser and Node. */
export type Run = { text: string; bold?: boolean; italic?: boolean };
export type Block = { kind: "h1" | "h2" | "h3" | "p" | "li" | "quote"; runs: Run[] };

const ENT: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
const decode = (s: string) => s.replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (m) => ENT[m] ?? m);

/** Tolerant HTML subset parser for the contentEditable editor: p/div/h1-h3/li/blockquote/br + b/strong/i/em. Anything else is text. */
export function htmlToBlocks(html: string): Block[] {
  const out: Block[] = [];
  let cur: Block | null = null;
  let bold = 0, italic = 0;
  let kind: Block["kind"] = "p";
  const flush = () => { if (cur && cur.runs.some((r) => r.text.trim())) out.push(cur); cur = null; };
  const start = (k: Block["kind"]) => { flush(); kind = k; cur = { kind: k, runs: [] }; };
  const re = /<\/?([a-zA-Z0-9]+)[^>]*>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[2] !== undefined) {
      const t = decode(m[2]).replace(/[\r\n]+/g, " ");
      if (!t) continue;
      if (!cur) cur = { kind, runs: [] };
      cur.runs.push({ text: t, bold: bold > 0 || undefined, italic: italic > 0 || undefined });
      continue;
    }
    const tag = m[1].toLowerCase();
    const closing = m[0].startsWith("</");
    if (tag === "b" || tag === "strong") bold += closing ? -1 : 1;
    else if (tag === "i" || tag === "em") italic += closing ? -1 : 1;
    else if (tag === "br") { flush(); cur = { kind, runs: [] }; }
    else if (["p", "div", "h1", "h2", "h3", "li", "blockquote"].includes(tag)) {
      if (closing) { flush(); kind = "p"; }
      else start(tag === "blockquote" ? "quote" : (tag === "div" ? "p" : (tag as Block["kind"])));
    }
  }
  flush();
  bold = italic = 0;
  return out.map((b) => ({ ...b, runs: b.runs.map((r) => ({ ...r, text: r.text.replace(/\s+/g, " ") })) }));
}

/** Plain text → blocks. Blank lines split paragraphs; a short ALL-CAPS first line is the title. */
export function textToBlocks(text: string): Block[] {
  const paras = text.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((p) => p.replace(/\n/g, " ").trim()).filter(Boolean);
  return paras.map((p, i) => {
    const title = i === 0 && p.length < 90 && p === p.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(p);
    return { kind: title ? "h1" : "p", runs: [{ text: p, bold: title || undefined }] } as Block;
  });
}

export const blocksToText = (bs: Block[]) => bs.map((b) => (b.kind === "li" ? "• " : "") + b.runs.map((r) => r.text).join("")).join("\n\n");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function blocksToHtml(bs: Block[]): string {
  return bs.map((b) => {
    const inner = b.runs.map((r) => { let t = esc(r.text); if (r.bold) t = `<b>${t}</b>`; if (r.italic) t = `<i>${t}</i>`; return t; }).join("");
    const tag = b.kind === "quote" ? "blockquote" : b.kind;
    return `<${tag}>${inner}</${tag}>`;
  }).join("");
}

/** Allowlist sanitiser: parses arbitrary HTML into the neutral block model (p/h1-3/li/quote + bold/italic) and re-renders it escaped.
 *  Scripts, event-handler attributes, links, iframes and styles cannot survive the round trip. */
export const sanitizeHtml = (raw: string): string => blocksToHtml(htmlToBlocks(raw));

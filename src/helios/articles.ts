import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { extractDocument } from "@/core/extract";
import { safeFetch, type SafeFetchOptions } from "./fetcher";
import type { LawEntry } from "./registry";

export type ArticleIndex = {
  abbr: string; url: string; sha256: string; fetchedAt: string; pages: number;
  articles: Record<string, { start: number; end: number }>;
  text: string;
};

const SUFFIX = "(?:\\s*(?:Bis|Ter|Qu[aá]ter|Quinquies|Sexies|Septies|Octies|Nonies|Decies))?(?:[-\\s][A-Z])?";

export const normArticle = (a: string) => a.toLowerCase().replace(/qu[aá]ter/, "quater").replace(/[\s-]+/g, "-").replace(/\.$/, "").trim();

/** Splits a law's plain text into articles ("Artículo 12.-", "Artículo 15 Bis.-" at line start). */
export function indexArticles(text: string): ArticleIndex["articles"] {
  const re = new RegExp(`(?:^|\\n)\\s*Art[íi]culo\\s+(\\d+${SUFFIX})\\s*[.º°-]`, "g");
  const hits: { n: string; at: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) hits.push({ n: normArticle(m[1]), at: m.index + (m[0].startsWith("\n") ? 1 : 0) });
  const out: ArticleIndex["articles"] = {};
  hits.forEach((h, i) => {
    if (!(h.n in out)) out[h.n] = { start: h.at, end: hits[i + 1]?.at ?? Math.min(text.length, h.at + 6000) };
  });
  return out;
}

export async function loadLawText(entry: LawEntry, deps: Pick<SafeFetchOptions, "fetchImpl" | "signal"> & { cacheDir?: string; maxPdfBytes?: number } = {}): Promise<ArticleIndex> {
  const dir = deps.cacheDir ?? join(process.cwd(), ".aegis-cache", "helios");
  const file = join(dir, `law-${entry.abbr.replace(/[^\w-]/g, "")}.json`);
  try {
    const c = JSON.parse(await readFile(file, "utf8")) as ArticleIndex;
    if (Date.now() - Date.parse(c.fetchedAt) < 7 * 24 * 3600 * 1000) return c;
  } catch { /* miss */ }
  const r = await safeFetch(entry.pdfUrl, { ...deps, accept: /pdf/i, maxBytes: deps.maxPdfBytes ?? 25 * 1024 * 1024, timeoutMs: 90_000 });
  const parsed = await extractDocument(r.bytes, "application/pdf", undefined, { maxPages: 3000, ocr: false });
  const text = parsed.pages.map((p) => p.text).join("\n");
  const idx: ArticleIndex = { abbr: entry.abbr, url: r.url, sha256: r.sha256, fetchedAt: r.fetchedAt, pages: parsed.pages.length, articles: indexArticles(text), text };
  await mkdir(dir, { recursive: true });
  await writeFile(file, JSON.stringify(idx));
  return idx;
}

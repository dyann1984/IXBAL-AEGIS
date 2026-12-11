import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { safeFetch, type SafeFetchOptions } from "./fetcher";

export type Hierarchy = "constitution" | "law" | "code" | "regulation" | "other";
export type LawEntry = {
  title: string;
  abbr: string; // e.g. "CCF"
  refUrl: string;
  pdfUrl: string;
  dofOriginal?: string; // ISO
  lastReform?: string; // ISO
  hierarchy: Hierarchy;
  authority: "Cámara de Diputados del H. Congreso de la Unión";
  jurisdiction: "federal";
};

const BASE = "https://www.diputados.gob.mx/LeyesBiblio/";
export const INDEX_URL = BASE + "index.htm";
const CACHE_DIR = () => join(process.cwd(), ".aegis-cache", "helios");
const TTL_MS = 24 * 3600 * 1000;

export const normTitle = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/&[a-z]+;/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

const isoFromDof = (s?: string) => (s ? s.split("/").reverse().join("-") : undefined);

export function hierarchyOf(title: string): Hierarchy {
  const t = normTitle(title);
  if (t.startsWith("constitucion")) return "constitution";
  if (t.startsWith("codigo")) return "code";
  if (t.startsWith("reglamento")) return "regulation";
  if (t.startsWith("ley")) return "law";
  return "other";
}

/** Parses the official "Leyes Federales Vigentes" index published by the Cámara de Diputados. */
export function parseIndex(html: string): LawEntry[] {
  const anchors = [...html.matchAll(/<a href="ref\/([\w.-]+)\.htm">\s*<font[^>]*>([^<]+)<\/font>/gi)];
  const out: LawEntry[] = [];
  anchors.forEach((m, i) => {
    const seg = html.slice(m.index!, anchors[i + 1]?.index ?? m.index! + 4000).slice(0, 4000);
    const dofs = [...seg.matchAll(/DOF\s+(\d{2}\/\d{2}\/\d{4})/g)].map((x) => x[1]);
    const pdf = /href="pdf\/([\w.-]+)\.pdf"/i.exec(seg);
    if (!pdf) return;
    const title = m[2].replace(/\s+/g, " ").trim();
    out.push({
      title, abbr: pdf[1], refUrl: BASE + `ref/${m[1]}.htm`, pdfUrl: BASE + `pdf/${pdf[1]}.pdf`,
      dofOriginal: isoFromDof(dofs[0]), lastReform: isoFromDof(dofs[1]), hierarchy: hierarchyOf(title),
      authority: "Cámara de Diputados del H. Congreso de la Unión", jurisdiction: "federal",
    });
  });
  return out;
}

export type RegistryDeps = Pick<SafeFetchOptions, "fetchImpl" | "signal"> & { cacheDir?: string; now?: () => number };

export async function loadRegistry(deps: RegistryDeps = {}): Promise<{ entries: LawEntry[]; fetchedAt: string; sha256: string; fromCache: boolean }> {
  const dir = deps.cacheDir ?? CACHE_DIR();
  const file = join(dir, "index.json");
  const now = deps.now?.() ?? Date.now();
  try {
    const c = JSON.parse(await readFile(file, "utf8"));
    if (now - Date.parse(c.fetchedAt) < TTL_MS) return { ...c, fromCache: true };
  } catch { /* no cache */ }
  const r = await safeFetch(INDEX_URL, { ...deps, accept: /text\/html/i, maxBytes: 5 * 1024 * 1024 });
  const charset = /charset=([\w-]+)/i.exec(r.contentType)?.[1] ?? "utf-8";
  const html = new TextDecoder(charset.toLowerCase().includes("8859") ? "latin1" : "utf-8").decode(r.bytes);
  const entries = parseIndex(html);
  if (entries.length < 20) throw new Error("El índice oficial no pudo interpretarse (estructura inesperada).");
  const payload = { entries, fetchedAt: r.fetchedAt, sha256: r.sha256 };
  await mkdir(dir, { recursive: true });
  await writeFile(file, JSON.stringify(payload));
  return { ...payload, fromCache: false };
}

export type LawMatch =
  | { kind: "exact"; entry: LawEntry }
  | { kind: "possible"; entry: LawEntry; score: number }
  | { kind: "none" };

export function matchLaw(entries: LawEntry[], title: string): LawMatch {
  const q = normTitle(title).replace(/^(la|el|los|las) /, "");
  const exact = entries.find((e) => normTitle(e.title) === q);
  if (exact) return { kind: "exact", entry: exact };
  const qs = new Set(q.split(" ").filter((w) => w.length > 2));
  let best: { e: LawEntry; s: number } | null = null;
  for (const e of entries) {
    const ts = new Set(normTitle(e.title).split(" ").filter((w) => w.length > 2));
    const inter = [...qs].filter((w) => ts.has(w)).length;
    const s = inter / Math.max(qs.size, ts.size, 1);
    if (!best || s > best.s) best = { e, s };
  }
  return best && best.s >= 0.75 ? { kind: "possible", entry: best.e, score: best.s } : { kind: "none" };
}

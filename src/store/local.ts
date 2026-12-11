import "server-only";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { devBypassAuth } from "@/lib/env";
import { AnalysisSchema, type Analysis } from "@/core/types";

/**
 * LOCAL MODE storage (development only, clearly separated): files under ./.aegis-local/<ownerId>/<analysisId>/.
 * Disabled in production. Supabase-backed storage is NOT implemented yet (see TASKS.md).
 * The original upload is written once as `original.bin` and never modified.
 */
const ROOT = join(process.cwd(), ".aegis-local");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const OWNER = /^[A-Za-z0-9_-]{1,64}$/;

export type Decision = { approval: "accepted" | "rejected"; editedText?: string; at: string };
export type ReviewState = { decisions: Record<string, Decision>; versions: { n: number; at: string; label: string; sha256: string }[] };

export function localModeEnabled() {
  return process.env.NODE_ENV !== "production" && devBypassAuth();
}

function dir(owner: string, id: string) {
  if (!localModeEnabled()) throw new Error("Almacenamiento local deshabilitado fuera del modo local de desarrollo.");
  if (!OWNER.test(owner) || !UUID.test(id)) throw new Error("Identificador inválido.");
  return join(ROOT, owner, id);
}

export const isValidId = (id: string) => UUID.test(id);

export async function saveAnalysis(owner: string, a: Analysis, original: Buffer) {
  const d = dir(owner, a.id);
  await mkdir(d, { recursive: true });
  await writeFile(join(d, "original.bin"), original, { flag: "wx" }); // wx: never overwrite the original
  await writeFile(join(d, "analysis.json"), JSON.stringify(a));
  await writeFile(join(d, "state.json"), JSON.stringify({ decisions: {}, versions: [] } satisfies ReviewState));
}

/** Owner-scoped read: a different owner can never resolve another owner's id (IDOR guard). */
export async function loadAnalysis(owner: string, id: string): Promise<Analysis | null> {
  try {
    const raw = await readFile(join(dir(owner, id), "analysis.json"), "utf8");
    return AnalysisSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function loadState(owner: string, id: string): Promise<ReviewState> {
  try {
    return JSON.parse(await readFile(join(dir(owner, id), "state.json"), "utf8"));
  } catch {
    return { decisions: {}, versions: [] };
  }
}

export async function saveState(owner: string, id: string, s: ReviewState) {
  await writeFile(join(dir(owner, id), "state.json"), JSON.stringify(s));
}

export async function listAnalyses(owner: string): Promise<Analysis[]> {
  if (!OWNER.test(owner) || !localModeEnabled()) return [];
  try {
    const ids = await readdir(join(ROOT, owner));
    const all = await Promise.all(ids.filter(isValidId).map((id) => loadAnalysis(owner, id)));
    return all.filter((a): a is Analysis => !!a).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function findDuplicate(owner: string, sha: string): Promise<Analysis | null> {
  return (await listAnalyses(owner)).find((a) => a.sha256 === sha) ?? null;
}

export async function deleteAnalysis(owner: string, id: string) {
  await rm(dir(owner, id), { recursive: true, force: true });
}

export async function saveCorrected(owner: string, id: string, n: number, text: string) {
  await writeFile(join(dir(owner, id), `corrected-v${n}.txt`), text, { flag: "wx" });
}

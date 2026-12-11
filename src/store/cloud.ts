import { AnalysisSchema, type Analysis } from "@/core/types";
import type { ReviewState } from "./local";

/**
 * CLOUD persistence for normal users. Every call runs with the CALLER'S OWN Supabase session (RLS decides access;
 * no service-role key). Original bytes go to the private bucket first, then the row; if the row insert fails the
 * object is removed (compensation), so a half-saved analysis is never visible. The original is written once (no upsert).
 */
export type Sb = {
  from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  storage: { from: (b: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const BUCKET = "documents";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMPTY = (): ReviewState => ({ decisions: {}, versions: [] });
export class CloudStoreError extends Error {}

export async function saveAnalysisCloud(sb: Sb, owner: string, a: Analysis, original: Buffer) {
  if (!UUID.test(a.id) || !UUID.test(owner)) throw new CloudStoreError("Identificador inválido.");
  const path = `${owner}/${a.id}/original.bin`; // server-built: never from user input
  const up = await sb.storage.from(BUCKET).upload(path, original, { contentType: "application/octet-stream", upsert: false });
  if (up.error) throw new CloudStoreError("No se pudo guardar el documento original.");
  const ins = await sb.from("user_analyses").insert({ id: a.id, owner_id: owner, document_name: a.documentName.slice(0, 200), sha256: a.sha256, size_bytes: original.length, storage_path: path, analysis: a, state: EMPTY() });
  if (ins.error) {
    await sb.storage.from(BUCKET).remove([path]); // compensate: no orphan file
    throw new CloudStoreError("No se pudo registrar el análisis.");
  }
}

export async function loadAnalysisCloud(sb: Sb, id: string): Promise<Analysis | null> {
  if (!UUID.test(id)) return null;
  const r = await sb.from("user_analyses").select("analysis").eq("id", id).maybeSingle();
  if (r.error || !r.data) return null;
  const p = AnalysisSchema.safeParse(r.data.analysis);
  return p.success ? p.data : null;
}

export async function listAnalysesCloud(sb: Sb): Promise<Analysis[]> {
  const r = await sb.from("user_analyses").select("analysis").order("created_at", { ascending: false }).limit(200);
  if (r.error || !r.data) return [];
  return (r.data as { analysis: unknown }[]).map((x) => AnalysisSchema.safeParse(x.analysis)).filter((p) => p.success).map((p) => (p as { data: Analysis }).data);
}

export async function findDuplicateCloud(sb: Sb, sha: string): Promise<Analysis | null> {
  const r = await sb.from("user_analyses").select("analysis").eq("sha256", sha).maybeSingle();
  if (r.error || !r.data) return null;
  const p = AnalysisSchema.safeParse(r.data.analysis);
  return p.success ? p.data : null;
}

export async function loadStateCloud(sb: Sb, id: string): Promise<ReviewState> {
  const r = await sb.from("user_analyses").select("state").eq("id", id).maybeSingle();
  const s = r.data?.state as Partial<ReviewState> | undefined;
  return { decisions: s?.decisions ?? {}, versions: s?.versions ?? [] };
}

export async function saveStateCloud(sb: Sb, id: string, s: ReviewState) {
  const r = await sb.from("user_analyses").update({ state: s }).eq("id", id).select("id");
  if (r.error || !r.data?.length) throw new CloudStoreError("No se pudo guardar el estado.");
}

export async function saveCorrectedCloud(sb: Sb, owner: string, id: string, n: number, text: string) {
  const r = await sb.storage.from(BUCKET).upload(`${owner}/${id}/corrected-v${n}.txt`, Buffer.from(text), { contentType: "text/plain", upsert: false });
  if (r.error) throw new CloudStoreError("No se pudo guardar la versión corregida.");
}

export async function deleteAnalysisCloud(sb: Sb, owner: string, id: string) {
  if (!UUID.test(id)) return;
  const r = await sb.from("user_analyses").delete().eq("id", id).select("id"); // RLS: only own rows match
  if (r.error || !r.data?.length) return;
  const l = await sb.storage.from(BUCKET).list(`${owner}/${id}`);
  const names = ((l.data ?? []) as { name: string }[]).map((f) => `${owner}/${id}/${f.name}`);
  if (names.length) await sb.storage.from(BUCKET).remove(names);
}
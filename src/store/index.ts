import "server-only";
import type { Analysis } from "@/core/types";
import type { SessionUser } from "@/lib/auth";
import { userSupabase } from "@/lib/auth";
import { isDemoCaseId, DEMO_CASES } from "@/demo/cases";
import { listDemoAnalyses, loadDemoAnalysis } from "@/demo/seed";
import * as local from "./local";
import * as cloud from "./cloud";
import type { ReviewState } from "./local";

/**
 * Storage facade. Demo users: base cases come from code (immutable), review decisions live in Postgres under RLS.
 * Everyone else: the existing local store (dev) - unchanged.
 */
/** Cloud persistence applies to real (non-demo) users of a Supabase deployment; local mode keeps using the disk (dev only). */
const isCloudUser = (u: SessionUser) => !u.isDemo && !u.devBypass && !local.localModeEnabled();
const sbOrThrow = async () => { const sb = await userSupabase(); if (!sb) throw new Error("Supabase no configurado."); return sb as unknown as cloud.Sb; };
export const cloudEnabled = (u: SessionUser) => isCloudUser(u);

const EMPTY: ReviewState = { decisions: {}, versions: [] };

export const isValidId = local.isValidId;

export async function loadAnalysisFor(u: SessionUser, id: string): Promise<Analysis | null> {
  if (u.isDemo) return isDemoCaseId(id) ? loadDemoAnalysis(id) : null; // demo users only ever see the base cases
  if (isDemoCaseId(id)) return null; // other users can never resolve demo cases through their own namespace
  if (isCloudUser(u)) { const sb = await userSupabase(); return sb ? cloud.loadAnalysisCloud(sb as unknown as cloud.Sb, id) : null; }
  return local.loadAnalysis(u.id, id);
}

export async function listAnalysesFor(u: SessionUser): Promise<Analysis[]> {
  if (u.isDemo) return listDemoAnalyses();
  if (isCloudUser(u)) { const sb = await userSupabase(); return sb ? cloud.listAnalysesCloud(sb as unknown as cloud.Sb) : []; }
  return local.listAnalyses(u.id);
}

export async function loadStateFor(u: SessionUser, id: string): Promise<ReviewState> {
  if (isCloudUser(u)) { const sb = await userSupabase(); return sb ? cloud.loadStateCloud(sb as unknown as cloud.Sb, id) : structuredClone(EMPTY); }
  if (!u.isDemo) return local.loadState(u.id, id);
  const sb = await userSupabase();
  if (!sb) return structuredClone(EMPTY);
  const { data } = await sb.from("demo_review_state").select("state").eq("owner_id", u.id).eq("case_id", slugOf(id)).maybeSingle();
  const s = data?.state as Partial<ReviewState> | undefined;
  return { decisions: s?.decisions ?? {}, versions: s?.versions ?? [] };
}

export async function saveStateFor(u: SessionUser, id: string, s: ReviewState) {
  if (isCloudUser(u)) return cloud.saveStateCloud(await sbOrThrow(), id, s);
  if (!u.isDemo) return local.saveState(u.id, id, s);
  const sb = await userSupabase();
  if (!sb) throw new Error("Supabase no configurado.");
  const { error } = await sb.from("demo_review_state").upsert({ owner_id: u.id, case_id: slugOf(id), state: s, updated_at: new Date().toISOString() });
  if (error) throw new Error("No se pudo guardar el estado de la demo.");
}

export async function resetDemoState(u: SessionUser) {
  if (!u.isDemo) return;
  const sb = await userSupabase();
  await sb?.from("demo_review_state").delete().eq("owner_id", u.id);
}

/** Corrected versions are generated in memory for the demo (nothing permanent is written). */
export async function saveCorrectedFor(u: SessionUser, id: string, n: number, text: string) {
  if (u.isDemo) return;
  if (isCloudUser(u)) return cloud.saveCorrectedCloud(await sbOrThrow(), u.id, id, n, text);
  return local.saveCorrected(u.id, id, n, text);
}

export async function saveAnalysisFor(u: SessionUser, a: Analysis, original: Buffer) {
  if (isCloudUser(u)) return cloud.saveAnalysisCloud(await sbOrThrow(), u.id, a, original);
  return local.saveAnalysis(u.id, a, original);
}
export async function findDuplicateFor(u: SessionUser, sha: string): Promise<Analysis | null> {
  if (isCloudUser(u)) { const sb = await userSupabase(); return sb ? cloud.findDuplicateCloud(sb as unknown as cloud.Sb, sha) : null; }
  return local.findDuplicate(u.id, sha);
}
export async function deleteAnalysisFor(u: SessionUser, id: string) {
  if (isCloudUser(u)) return cloud.deleteAnalysisCloud(await sbOrThrow(), u.id, id);
  return local.deleteAnalysis(u.id, id);
}
/** Can this user persist analyses at all (local dev disk or cloud)? */
export const canPersist = (u: SessionUser) => !u.isDemo && (local.localModeEnabled() || isCloudUser(u));

const slugOf = (id: string) => DEMO_CASES.find((c) => c.id === id)?.slug.slice(0, 40) ?? "unknown";
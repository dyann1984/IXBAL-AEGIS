import "server-only";
import { parsedFromText } from "@/core/extract";
import { analyzeDocument } from "@/core/orchestrator";
import { sha256 } from "@/core/ingest";
import type { Analysis } from "@/core/types";
import { DEMO_CASES, type DemoCase } from "./cases";

const cache = new Map<string, Promise<Analysis>>();

/** Runs the REAL deterministic pipeline on the synthetic text; id/date are pinned so links and the immutable base are stable. */
export function demoAnalysis(c: DemoCase): Promise<Analysis> {
  let p = cache.get(c.id);
  if (!p) {
    p = analyzeDocument(parsedFromText(c.text), { name: c.file, mime: "text/plain", sha256: sha256(Buffer.from(c.text)), sizeBytes: Buffer.byteLength(c.text) })
      .then((a) => ({ ...a, id: c.id, createdAt: "2026-12-01T12:00:00.000Z" }));
    cache.set(c.id, p);
  }
  return p;
}

export const findDemoCase = (id: string) => DEMO_CASES.find((c) => c.id === id) ?? null;

export async function loadDemoAnalysis(id: string): Promise<Analysis | null> {
  const c = findDemoCase(id);
  return c ? demoAnalysis(c) : null;
}

export async function listDemoAnalyses(): Promise<Analysis[]> {
  return Promise.all(DEMO_CASES.map(demoAnalysis));
}
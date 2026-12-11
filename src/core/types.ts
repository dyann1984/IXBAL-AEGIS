import { z } from "zod";

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export const VERIFICATION = ["VERIFIED", "NEEDS_REVIEW", "UNSUPPORTED", "CONFLICT", "REJECTED"] as const;
export const AGENT_IDS = ["ixbal-core", "xray", "kin", "balam", "chronos", "ahtzib", "helios", "redteam", "aegis"] as const;

export const AgentIdSchema = z.enum(AGENT_IDS);
export type AgentId = z.infer<typeof AgentIdSchema>;

/** A stable, addressable piece of the document. offsets are relative to the page text. */
export const FragmentSchema = z.object({
  id: z.string().regex(/^f-[0-9a-f]{10}$/),
  page: z.number().int().min(1),
  index: z.number().int().min(0),
  kind: z.enum(["heading", "clause", "paragraph", "table-row"]),
  label: z.string().optional(), // e.g. "PRIMERA"
  text: z.string(),
  start: z.number().int().min(0),
  end: z.number().int().min(0),
});
export type Fragment = z.infer<typeof FragmentSchema>;

export const PageSchema = z.object({
  number: z.number().int().min(1),
  text: z.string(),
  ocr: z.boolean(),
  ocrConfidence: z.number().min(0).max(100).optional(), // engine-reported, 0-100
});
export type Page = z.infer<typeof PageSchema>;

export const ParsedDocumentSchema = z.object({
  pages: z.array(PageSchema),
  fragments: z.array(FragmentSchema),
  warnings: z.array(z.string()),
});
export type ParsedDocument = z.infer<typeof ParsedDocumentSchema>;

export const EvidenceSchema = z.object({
  kind: z.enum(["document-text", "official-source"]),
  url: z.string().url().optional(),
  title: z.string().optional(),
  authority: z.string().optional(),
  excerpt: z.string(),
  location: z.string().optional(),
  retrievedAt: z.string().optional(),
  status: z.enum(VERIFICATION),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const CorrectionSchema = z.object({
  /** exact text in the page that would be replaced (must exist at [start,end)) */
  replaceStart: z.number().int().min(0),
  replaceEnd: z.number().int().min(0),
  original: z.string(),
  proposed: z.string(),
  rationale: z.string(),
  /** substantive = may change meaning/obligations; always needs explicit human approval */
  substantive: z.boolean(),
  /** true when the proposed text is a placeholder the human must complete */
  placeholder: z.boolean().default(false),
});
export type Correction = z.infer<typeof CorrectionSchema>;

export const FindingSchema = z.object({
  id: z.string().min(1),
  agent: AgentIdSchema,
  type: z.string().min(1),
  severity: z.enum(SEVERITIES),
  page: z.number().int().min(1),
  fragmentId: z.string(),
  start: z.number().int().min(0),
  end: z.number().int().min(0),
  excerpt: z.string(),
  explanation: z.string().min(1),
  evidence: z.array(EvidenceSchema),
  correction: CorrectionSchema.nullable(),
  verification: z.enum(VERIFICATION),
  method: z.enum(["deterministic", "ai"]),
  /** Qualitative, never a pseudo-precise percentage. */
  uncertainty: z.enum(["low", "medium", "high"]),
  uncertaintyNote: z.string(),
  approval: z.enum(["pending", "accepted", "rejected"]).default("pending"),
  requiresHumanReview: z.boolean(),
  redTeamNote: z.string().optional(),
});
export type Finding = z.infer<typeof FindingSchema>;

export const AgentRunSchema = z.object({
  agent: AgentIdSchema,
  status: z.enum(["completed", "failed", "timeout", "skipped", "cancelled"]),
  startedAt: z.string(),
  durationMs: z.number().min(0),
  findings: z.number().int().min(0),
  attempts: z.number().int().min(1),
  method: z.enum(["deterministic", "ai"]),
  error: z.string().optional(),
});
export type AgentRun = z.infer<typeof AgentRunSchema>;

export const AnalysisSchema = z.object({
  id: z.string().uuid(),
  documentName: z.string(),
  mime: z.string(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  sizeBytes: z.number().int(),
  createdAt: z.string(),
  classification: z.object({ type: z.string(), jurisdiction: z.string(), basis: z.string() }),
  document: ParsedDocumentSchema,
  findings: z.array(FindingSchema),
  runs: z.array(AgentRunSchema),
  timeline: z.array(z.object({ iso: z.string(), raw: z.string(), page: z.number(), fragmentId: z.string(), role: z.string() })),
  risk: z.object({ index: z.number().int().min(0).max(100), methodology: z.string(), breakdown: z.record(z.string(), z.number()) }),
  mode: z.literal("deterministic"),
  totalMs: z.number(),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

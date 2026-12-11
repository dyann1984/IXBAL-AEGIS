# MISSION 003 — EVIDENCE SHIELD — Final report

Branch `feat/mission-003-evidence-shield`; checkpoint commit `c0f0827` (also contains a parallel session's jury-demo work). Only observed results are reported.

## Verdict
**Partial GO for MISSION 004; NO-GO for production.** Reasons for NO-GO: per-user persistence/RLS for uploaded documents is not implemented/validated (no Supabase service credentials); Claude/Gemini adapters unverified; local-model latency 100–160 s per document; benchmark B/C incomplete.

## What was built (all tested unless noted)
| Area | Result |
|---|---|
| Baseline | 56 vitest + 7 E2E green before changes; tag `checkpoint/mission-002` |
| Providers | Common interface, Zod validation, timeout, cancel, bounded retries, budget, consent gate, redaction. Ollama verified live; Claude/Gemini coded but **not run against real APIs** |
| Modes | deterministic / local-private / hybrid shown in UI; fallback shown honestly (a model timeout produced mode DETERMINISTA with explicit notice, observed live) |
| HELIOS | Query decomposer, registry (248 federal laws from Cámara de Diputados), article indexer, ranker/matcher (lexical), temporal/jurisdiction validators, contradiction detector, abstention; evidence carries id, URL, authority, article, excerpt, publication/consult dates, jurisdiction, vigencia, source doc, SHA-256, verification |
| KIN | Statuses confirmed-nonexistent / not-found / pending / possibly-inapplicable / supported. Live: art. 9999 CCF → confirmed nonexistent (last article 3074); art. 2398 → supported |
| BALAM | Category taxonomy; rescission-with-notice context rule (rule kept, not deleted) |
| CHRONOS | Temporal event graph; delivery-before-execution detected; retroactivity downgrades to hypothesis; legal-deadline computation always abstains |
| X-RAY | Missing-annex detection (+ AI contextual review with verbatim-quote location check) |
| Red Team | AI audit with CONFLICT + dissent (both positions kept); deterministic stage unchanged |
| OCR | Scanned and mixed PDFs, page coordinates, quality warnings, page limit, cancellation, progress stream |
| Chatbot IXBAL | Floating, minimizable, ES/EN, grounded on the analysis, local-only model, abstains, labelled "sin modelo" fallback |
| Security | SSRF allowlist/DNS-rebinding/redirect/size tests; prod build: 15/15 private routes blocked with bypass env set |
| Supabase | `scripts/validate-supabase.mjs` ready; **BLOCKED** (no credentials) — DB isolation not certified |

## Metrics (observed)
Deterministic benchmark A (36 synthetic docs, 122 keyed cases, seeded generator): precision 0.971, recall 0.828, F1 0.894, FP 3, FN 21. Dev F1 0.893 / held-out eval F1 0.895. Misses: 12 term-date phrases not recognised (engine limitation), 9 citations to real laws with impossible articles (offline mode cannot verify; HELIOS does it live). Corpus v1 had a generator artifact (repeated surnames → 12 FP), fixed and disclosed; v1 results kept.
Architectures B (Ollama) and C (hybrid + HELIOS + Red Team): full-subset run was cancelled after ~17 min without output; see `eval/results/*partial*` for any completed documents. **No superiority of B/C over A is claimed.**
Ollama probe (`eval/model-probe.json`): qwen3:4b-instruct-2507 best (4 valid findings); 3B/1.5B weaker.
Tests: vitest 92 passed/3 skipped; playwright 10 passed + 1 live passed (8.9 min); lint 0; tsc clean; build pass; audit 0.

## Screenshots (real, `docs/screenshots/`)
01-login, 02-dashboard, 03-upload-modes, 04-results, 05-results-assistant, 06-agents, 07-live-local-private.
Visual comparison with the official reference images was **not possible**: they never reached the agent. No visual-fidelity claim is made.

## Limitations / vulnerabilities / blockers
- DOF (dof.gob.mx) fails TLS trust on this machine; excluded, not bypassed. SCJN/OJN hosts allowlisted but no connectors yet.
- Claim–evidence matching is lexical; "supported" means text exists and is lexically compatible, not legally sufficient. Vigencia on the document date is generally undetermined.
- AI findings are hypotheses (NEEDS_REVIEW); the 4B model can produce weak/incorrect reasoning (e.g. flagged a $10,000 vs "cinco mil" discrepancy correctly but also labelled benign clauses ambiguous).
- In-memory rate limiter; no nonce CSP; no malware scanning; local store unencrypted.
- Analyze route requires local mode (no Supabase persistence for normal users).

## Next steps (time attack)
Doc Studio (Word→PDF, PDF operations, export), Supabase persistence + run RLS script on a test project, Vercel deployment prep, visual audit when references are provided, faster inference (shorter prompts/GPU), complete B/C benchmark on a reduced subset.

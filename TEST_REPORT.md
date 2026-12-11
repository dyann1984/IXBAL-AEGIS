# Test report (observed results only)
2026-12-11, Node v24.22.3, Windows 11 — MISSION 002:
- lint: 0 problems. tsc --noEmit: clean. build: pass. npm audit: 0 vulnerabilities.
- vitest: 8 files / 56 tests passed (incl. real Tesseract OCR).
- playwright (chromium): 7/7 passed.
- eval corpus: 15/16 detected, 1 false positive, 1 miss (see MISSION_002_FINAL_REPORT.md).
Not run: RLS tests (no Supabase), provider-failure tests with real providers, accessibility audit, visual comparison with references.
MISSION 001 results (earlier): 6 unit tests passed; build passed.
## P7 - Jury Experience (2026-12-11)
- Real Supabase Auth user demo@ixbal-aegis.com (confirmed, no admin role, app_metadata.demo=true). No AEGIS_DEV_BYPASS_AUTH.
- `npx playwright test -c playwright.demo.config.ts` -> 4 passed (anon rejected; 'Acceder a la demo' real login ES/EN; 4 fictitious cases analysed live, DELETE=403, upload=403, decisions persisted in Postgres + reset; RLS: insert documents denied, is_demo read-only, profile delete denied, anon sees nothing).
- AI quota: consume_ai_quota() verified in SQL as the demo user: 19..0 then -1 (limit 20/day, enforced in DB). Rolled back after the test.
- tsc clean, eslint clean, vitest 89 passed / 2 skipped.
- Not done: uploads for the demo (disabled by design); Supabase persistence for normal users is still NOT implemented; leaked-password protection is a dashboard setting (not enabled).

## MISSION 003 (2026-12-11, observed)
- tsc clean; eslint 0 problems; `npm run build` pass (20 routes); `npm audit` 0 vulnerabilities.
- vitest: 92 passed / 3 skipped (live/opt-in) - includes tests/evidence.test.ts (SSRF, HELIOS statuses, provider failures/malformed/timeout/cancel/budget/consent, AI invented locations dropped, AI Red Team CONFLICT, fallback honesty, injection wrapper, CHRONOS, BALAM context, X-RAY annex, chatbot grounding), scanned/mixed-PDF OCR + cancellation tests, benchmark generator tests.
- playwright: 7 original + 3 new passed; opt-in LIVE test (real Ollama + real Camara de Diputados) passed in 8.9 min: reference to art. 9999 CCF -> "Inexistente confirmada" (last article 3074, source hash recorded), art. 2398 -> "Existe y respaldada", mode badge LOCAL PRIVADO.
- Production check `node scripts/check-prod-routes.mjs`: 15/15 private routes blocked with AEGIS_DEV_BYPASS_AUTH=true.
- Live official-source test (AEGIS_LIVE=1): registry 248 laws, CCF 370 pages indexed.
- Ollama probe (eval/model-probe.json): qwen3:4b-instruct-2507 4 valid issues/125 s; qwen2.5:3b 3 issues (2 invented locations dropped); qwen2.5:1.5b 0 issues.
- Benchmark A (deterministic, corpus v2, 36 docs / 122 keys, observed): P 0.971, R 0.828, F1 0.894, FP 3, FN 21 (dev F1 0.893, held-out eval F1 0.895). Misses: 12 term-date-mismatch (phrase "plazo sera de" not recognised: engine limitation) and 9 CCF-9999 citations (offline KIN cannot verify known laws; HELIOS can). Corpus v1 (names with repeated surnames) gave 12 extra repeated-word FPs: generator artifact, fixed and disclosed (eval/results/A-deterministic-corpus-v1.json kept).
- Benchmark B/C: a 3-document run exceeded ~17 min with no output and was cancelled (only that process). A reduced C run (1 doc, 150 s inference timeout, 1 audit) is in eval/results/*partial*.json if it finished. No claim of B/C superiority is made.
- NOT run: Claude/Gemini adapters against real APIs (no keys); Supabase RLS validation (no service-role credentials; script ready, exits BLOCKED); visual comparison with reference images (never delivered); Vercel deployment.

## MISSION 004 (observed)
lint 0; tsc clean; build pass; npm audit 0; vitest 109 passed / 3 skipped; playwright 12 passed / 1 skipped (live opt-in); `node scripts/check-prod-routes.mjs`: PASS 19/19. New: tests/studio.test.ts (DOCX/PDF export+import, merge/split/rotate/reorder/delete, original intact, diff, accepted corrections in exported PDF, report, ICS, cloud static checks, provider env), e2e/mission4.spec.ts (full flow to corrected PDF; PDF tools).

## MISSION 005 (observed)
vitest 110 passed/3 skipped; playwright 15 passed/1 skipped; lint 0; tsc clean; build OK; npm audit 0; check-prod-routes 19/19; validate-supabase 27/27 (anon+demo).

## MISSION 007 (observed)
vitest 112/3 skipped; playwright 15 passed/1 skipped; cloud e2e (deployed Preview) 6 passed; validate-supabase 52/52; check-prod-routes 19/19; lint 0; tsc clean; build OK; npm audit 0.


## OPERATION PHOENIX (branch feat/phoenix-ui)
- New Preview (NOT production): https://ixbal-aegis-5kh803iin-dyann1984s-projects.vercel.app (previous rc.3 Preview ixbal-aegis-pwlbc8amd... untouched).
- Delivered: browser camera + multi-page capture/crop/rotate/contrast/PDF; Tesseract.js OCR in the browser (self-hosted in public/tesseract, Web Worker, cancel, progress); transient legal scan `/scan` (nothing stored); antivirus dashboard (ACTIVAR PROTECCION AEGIS runs real readiness checks) and verdict panel (VER ERRORES / VER EVIDENCIAS / CORREGIR / DESCARGAR); agent command center with per-agent avatars and real run stats; floating IXBAL avatar chat; new horizontal logo; textured pyramid/jungle scene; Doc Studio quick-action bar.
- Verified: vitest 112 pass/3 skip; local Playwright 19 pass/1 skip; check-prod-routes 19/19; cloud Playwright on the new Preview 12/12 (camera with fake device, browser OCR 65 chars 96%, photographed contract -> 6 findings, demo + chat, two-user Supabase isolation, auth dashboard/agents/studio/scanner).
- Honest limits: reference images docs/reference/*.webp were NOT in the repo, so visual fidelity to them is NOT certified (original vector art only). Real-phone camera not tested (fake device only). No Gemini/Claude key exists: deterministic + HELIOS only. Server-side OCR on Vercel still disabled (browser OCR is the cloud path). KIN consults official sources only via HELIOS in local-private/hybrid modes; copy corrected.

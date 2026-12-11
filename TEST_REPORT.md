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


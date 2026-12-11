# Test report (observed results only)
2026-12-11, Node v24.22.3, Windows 11 — MISSION 002:
- lint: 0 problems. tsc --noEmit: clean. build: pass. npm audit: 0 vulnerabilities.
- vitest: 8 files / 56 tests passed (incl. real Tesseract OCR).
- playwright (chromium): 7/7 passed.
- eval corpus: 15/16 detected, 1 false positive, 1 miss (see MISSION_002_FINAL_REPORT.md).
Not run: RLS tests (no Supabase), provider-failure tests with real providers, accessibility audit, visual comparison with references.
MISSION 001 results (earlier): 6 unit tests passed; build passed.
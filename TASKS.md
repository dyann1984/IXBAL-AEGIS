# Tasks
## Done (M001) scaffold, design system, auth screens, dashboard, schema, CI.
## Done (M002) ingestion, extraction+OCR, orchestrator, 8 deterministic agents, review UI, corrections, agents center, demo, eval harness, 56 unit + 7 E2E tests. See MISSION_002_FINAL_REPORT.md.
## Next (M003)
1. KIN/HELIOS official-source retrieval (allowlisted fetch, evidence fields: url, title, authority, date, excerpt, location, retrieved_at).
2. Provider adapters (Ollama → Claude → Gemini) with consent gate, timeouts, schema validation; re-run prompt-injection tests with a real model.
3. Supabase persistence (storage bucket, tables) + two-user RLS tests against a live project.
4. DOCX/PDF export of corrected version; scanned-PDF OCR (render pages).
5. Missing rules found by eval (delivery-before-execution); grow corpus; nonce-based CSP; shared rate limiter.
6. Visual audit against the reference images.
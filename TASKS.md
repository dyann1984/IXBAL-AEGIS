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

## M004 done: Doc Studio, PDF/DOCX export, PDF ops, Legal Diff, reports, CHRONOS calendar/ICS, cloud provider selection, Vercel prep.
## Next (M005): Supabase persistence + RLS validation, progressive AI results, Storage upload path, OCR on Vercel check, visual certification vs reference images, deployment (needs authorization).

## M006 backlog: user persistence in Supabase, direct-to-Storage upload, two-user RLS run, apply 0005, cloud AI certification, nonce CSP, Vercel Preview (authorisation), visual certification with docs/reference/*.webp.

# Architecture (after MISSION 002)
- `src/core`: ingest (validation, SHA-256), extract (PDF/DOCX/TXT/OCR), segment (stable fragments), patterns (dates, amounts, legal refs), orchestrator (select, parallel run, timeout, retry, cancel, dedupe, risk), corrections (apply accepted edits to a copy), report, types (Zod contracts).
- `src/agents`: one module per agent (xray, chronos, kin, balam, ahtzib, aegis; helios + redteam as audit stages). All deterministic.
- `src/store/local.ts`: LOCAL MODE storage (.aegis-local/<owner>/<id>/), dev only.
- `src/app/api`: `/api/analyze`, `/api/review/[id]` (GET report, POST corrected, DELETE), `/api/review/[id]/decision`; all through `lib/api.guard` (auth, origin, rate limit).
- `/eval`: answer keys + metrics, outside `src/` (a test enforces that src never imports it).
- `supabase/migrations`: schema + RLS (not yet applied/tested).
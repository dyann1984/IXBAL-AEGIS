# Vercel readiness (MISSION 004) - checked state

| Item | State |
|---|---|
| Production build | `npm run build` passes (see TEST_REPORT.md) |
| Runtime | All API routes use `runtime = "nodejs"`; no Edge-only APIs |
| LibreOffice / child processes | None. Word->PDF is content-based (pdf-lib), with an on-screen warning. Enforced by tests/studio.test.ts |
| Document engine | pdf-lib, docx, mammoth, pdfjs-dist: pure JS; exports run in the browser (no server disk) |
| Ollama | Never used when `VERCEL` is set (`runtimeEnv()`); cloud = deterministic + HELIOS, plus Claude/Gemini only with keys AND per-analysis consent. No simulated AI |
| Request size | Serverless bodies ~4.5 MB: set `AEGIS_MAX_UPLOAD_MB<=4` on Vercel; larger files need direct-to-Storage upload (NOT implemented) |
| Function duration | `vercel.json` sets maxDuration (analyze 300 s). Plan limits apply; deterministic analysis takes ms, OCR/AI longer |
| OCR | tesseract.js + @napi-rs/canvas: Linux prebuilds exist, but language data is fetched at runtime and cold starts are slow: UNVERIFIED on Vercel |
| Local disk | `.aegis-local/` and `.aegis-cache/` are dev-only; Vercel FS is read-only except /tmp. **Persistence for normal users must use Supabase (owned by the infra session; NOT done)**. Until then `/api/analyze` returns 503 outside local mode |
| Auth / protected routes | Verified on a production build: 15/15 private routes blocked with the dev bypass env set (`node scripts/check-prod-routes.mjs`) |
| Demo mode | Served from code (src/demo) + RLS-scoped Postgres state; uploads disabled (403) |
| Env vars to set | NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (public); SUPABASE_SERVICE_ROLE_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY (server-only, optional); AEGIS_DEV_BYPASS_AUTH must be absent/false |
| Not done | Actual deployment (requires authorization), Storage upload path, OCR verification on Vercel |
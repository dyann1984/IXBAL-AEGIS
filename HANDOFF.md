# Handoff (updated end of MISSION 002)
Branch: `feat/mission-002-legal-core` (from main@671c66d, tag checkpoint/mission-001). Last commit: `git log -1`.
Run: set `.env.local` → `AEGIS_DEV_BYPASS_AUTH=true`; `npm run dev`; open /review/new or /demo.
Verify: `npm run lint && npx tsc --noEmit && npm test && npm run e2e && npm run build`.
Read first: MISSION_002_FINAL_REPORT.md, TASKS.md, SECURITY.md, ARCHITECTURE.md.
Next priority: MISSION 003 — (1) KIN official-source lookup (SSRF-safe allowlist: diputados.gob.mx, dof.gob.mx, scjn.gob.mx), (2) provider adapters (Ollama local first; never send documents to external AI without user consent), (3) Supabase persistence + real RLS tests, (4) visual audit vs reference images (user must supply them).
Blockers: no Supabase/AI credentials; hackathon rules and reference images unavailable to the agent.
Windows gotcha: PowerShell 5.1 Get-Content/Set-Content corrupt UTF-8 accents — use [IO.File] with UTF8 or the editor tools.
P7 (2026-12-11): jury demo = src/demo/*, src/store/index.ts facade, migrations 0001-0004 applied to the connected Supabase project. Demo creds in src/lib/demo.ts (intentionally public). Run E2E: npx playwright test -c playwright.demo.config.ts. .env.local now holds Supabase URL/anon key and AEGIS_DEV_BYPASS_AUTH=false (set true again only for the local-upload flow).

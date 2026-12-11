# MISSION 007 - Final launch report (branch release/ixbal-aegis-v1)
## Supabase (project ixbal-aegis, ref vdncrwgggsygchlrbevy - confirmed via CLI project list; only this project was touched)
- Before: 1 user (demo), 0 documents/objects (nothing to lose). Backup of grants/policies/bucket: `docs/evidence/pre-migration-schema-snapshot.txt`.
- Migrations reviewed (no DROP/DELETE/TRUNCATE of data; 0005 = revokes/grants, additive constraints, indexes, bucket limits; 0006 = new table). Applied in order **0005 then 0006**, verified by catalog query: 4 ownership constraints present, bucket limit 26214400 and private, demo_review_state/ai_usage/profiles grants preserved (profiles UPDATE only on display_name, lang), `user_analyses` exists with 2 policies (owner + restrictive no-demo).
- Fixes found by running against the real DB: `0006` used a subquery in a column DEFAULT (invalid) -> `auth.uid()`; cloud store uploaded originals as `application/octet-stream` which the new bucket allow-list rejects -> now uses the real MIME. Both would have failed in production.
- Two synthetic confirmed users created through the owner's authorised SQL access (credentials only in git-ignored `.env.local`, never in files delivered).
- `scripts/validate-supabase.mjs`: **52/52 pass** (anon, demo account, two independent users: reads/writes/deletes/downloads/signed URLs/folder listing/uploads into other folder/owner spoofing/cross-owner FK/message injection/is_demo/audit forging/quota RPC).
## Real persistence flow (no mocks) - `e2e-cloud/cloud.spec.ts`
login -> upload synthetic contract -> analyze -> open evidence -> accept correction -> logout (session verified ended) -> new clean login -> analysis listed and decision persisted -> corrected text exported (contains the correction, original wording absent) -> original SHA-256 equal in API, DB row and downloaded Storage object -> user B gets 404 on every API and nothing via direct Supabase -> A deletes: row and storage object gone. Passed locally on a production build AND on the deployed Preview.
## What is stored where
JSONB snapshot in `user_analyses` (analysis incl. findings, evidence, timeline, agents' output; review state = decisions + corrected-version hashes) + original bytes and corrected-version texts in the private bucket. NOT persisted normalised: findings/evidence/corrections/agent_runs/conversations/messages tables stay unused; chat history is not persisted; no server-written audit_events (clients cannot insert them by design).
## Vercel
Project `ixbal-aegis` (hobby, no cost). Public env only (Supabase URL + publishable key, auth flags). No service-role key, no dev bypass. Build OK on Vercel. maxDuration reduced to Hobby limit (300 s). Deployment protection (SSO) **disabled for this project only** so the jury needs no Vercel account (verified: HTTP 200 anonymously). Nothing promoted to production.
**Preview URL: https://ixbal-aegis-pwlbc8amd-dyann1984s-projects.vercel.app**
Deployed checks (6/6): persistence+isolation (3), jury journey from clean sessions (2), OCR behaviour (1). Timings: home 0.65 s, live /demo analysis 0.44 s, demo login 1.1 s, case page 0.9 s, corrected-PDF export 0.26 s, chatbot reply 1.2 s (deterministic).
## Findings on the cloud runtime
- **OCR does not complete on Vercel** (image upload hung >170 s). Now fails fast (422 OCR_UNAVAILABLE) with an honest message; digital PDFs/DOCX/TXT work. OCR remains local-only.
- Cloud AI: no Gemini/Claude key exists -> not tested; deterministic + HELIOS mode, labelled.
- HELIOS official-source lookup on Vercel was exercised only through the demo's legal-citation finding; live outbound lookup to Cámara de Diputados from Vercel not separately benchmarked.
## Design branch
agent/antigravity/premium-ui is mid-merge (UU conflicts in HANDOFF/TASKS/TEST_REPORT/chronos/security/studio pages); not touched, not integrated. Its screenshots (ui-001-*) are theirs and unverified by me. Visual fidelity NOT certified (reference images absent).
## Tests
lint 0 errors/0 warnings; tsc clean; build OK; npm audit 0; vitest 112 passed/3 skipped; playwright local 15 passed/1 skipped; cloud 6 passed; prod routes 19/19; Supabase 52/52; tracked-file secret scan: only a fake key in a redaction test.

# CLOUD VALIDATION REPORT (MISSION 005)
- Supabase project host `vdncrwgggsygchlrbevy.supabase.co`, publishable key (anon). Evidence: `docs/evidence/supabase-validation.json` (27/27 checks pass: anon + demo account).
- Auth: demo sign-in works (checks ran with a real session). Open signup rejects `example.com` addresses; creating real test users needs a mailbox or the admin API.
- Migrations: repo has 0001-0005. Observed live behaviour is consistent with 0001-0004 applied (grants, restrictive demo policies). 0005 (cross-owner FKs, bucket limits, indexes) applied status UNKNOWN: cannot be read with a publishable key.
- Storage: bucket privacy confirmed only as far as anon cannot list it. Owner-folder policy and signed URLs unverified (needs two users).
- AI cloud (Claude/Gemini): NO credentials present -> not tested. The cloud runtime therefore runs deterministic + HELIOS and says so. No simulated AI.
- Vercel: CLI is installed locally but no Preview deployment was made (no authorization). `vercel.json`, env vars and limits in `docs/VERCEL_READINESS.md`.
## Exact blockers
1. Two confirmed test users (or a mailbox that can receive confirmation e-mails) to run `TEST_USER_A_*`/`TEST_USER_B_*`.
2. A DB owner/CLI session to apply `0005_genesis_hardening.sql` (or confirm it is applied).
3. `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` authorised for synthetic-document testing.
4. Authorisation to create a Vercel Preview.

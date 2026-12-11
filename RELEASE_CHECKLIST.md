# RELEASE CHECKLIST - v1.0.0-rc.1
- [x] Branches integrated in `release/ixbal-aegis-v1` (M004 + supabase-infra; design worktree branch `agent/antigravity/premium-ui` has uncommitted UI work and was NOT merged - owned by another session)
- [x] lint, tsc, build, vitest 110/3 skipped, playwright 15 passed/1 skipped, npm audit 0
- [x] 19/19 private routes blocked in production build
- [x] Supabase anon + demo isolation (27 checks)
- [x] Editor XSS fixed + tested; security center real data only
- [ ] Two-user RLS/Storage validation (BLOCKED)
- [ ] Apply migration 0005 to the live project (BLOCKED: no DB admin access)
- [ ] Cloud AI provider certification (BLOCKED: no keys)
- [ ] Direct-to-Storage upload / user persistence (NOT built)
- [ ] Vercel Preview (needs authorisation) then OCR/export checks there
- [ ] Official visual references (`docs/reference/*.webp` absent) -> visual certification
- [ ] Nonce-based CSP
Verdict: GO FOR PUBLIC DEMO (local/isolated demo; publication pending Preview authorisation). NO-GO FOR GENERAL PRODUCTION.

## M006 update
- [x] cloud persistence implemented + unit tests (not live-verified)
- [x] DOCX zip-bomb guard
- [ ] apply 0005, 0006 on live DB (needs owner OK)
- [ ] two-user run
- [ ] Preview + cloud E2E
- [ ] premium UI merge
- [ ] cloud AI call

## M007
- [x] 0005+0006 applied and verified
- [x] two-user isolation (52 checks)
- [x] real persistence flow
- [x] Preview deployed + jury journey on URL
- [ ] sign-up flow / Auth URLs
- [ ] shared rate limit
- [ ] OCR in cloud
- [ ] cloud AI key
- [ ] design merge
- [ ] hackathon rules / repo URL

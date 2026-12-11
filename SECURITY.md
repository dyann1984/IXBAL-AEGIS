# Security (state after MISSION 002)
Implemented & tested: magic-byte/MIME/extension validation; size limit; filename sanitisation; write-once original; owner-scoped local store (traversal-safe ids); IDOR → 404; same-origin check on mutating routes (CSRF); per-user rate limits; Zod validation; log redaction; security headers/CSP; dev bypass inert in production (production run returned 401); documents treated as untrusted data and never concatenated into any instruction (no model is used); AEGIS flags injection text.
NOT implemented/validated: Supabase RLS (migration unverified on a live DB); SSRF controls (no outbound fetch exists yet — add allowlist before KIN lookup); nonce CSP; malware scanning; shared rate limiter; XSS review is by construction (React escaping, no dangerouslySetInnerHTML).

# Security - state after MISSION 003
New and tested (unit tests in tests/evidence.test.ts, production check in scripts/check-prod-routes.mjs):
- SSRF: outbound fetches only to an https host allowlist, no credentials/IP literals/non-443 ports, private/loopback/link-local/metadata IPs rejected at connect time (DNS-rebinding safe), redirects revalidated per hop, size cap, timeout, per-host spacing. Ollama URL must be loopback.
- Prompt injection: documents are wrapped in a random-boundary data block with a system guard; model output must satisfy a Zod schema; quotes must exist verbatim in the document (invented locations dropped); AI findings can never be VERIFIED; AI cannot change policy, call tools, or touch the filesystem (no tools are exposed). Injection text is also flagged by AEGIS.
- External providers: consent gate in code (no consent flag -> no call), per-analysis call/char budget, API keys read server-side only, never NEXT_PUBLIC; log/error redaction now includes Google API keys.
- The chatbot only uses the local provider; document text never leaves the machine through chat.
- Production build: with AEGIS_DEV_BYPASS_AUTH=true set, all 9 private pages redirect to /login and all 6 private API routes return 401 (15/15, `node scripts/check-prod-routes.mjs`).
NOT validated / known gaps: Supabase RLS for normal-user data (no service-role credentials available; `scripts/validate-supabase.mjs` is ready but was not run); Claude and Gemini adapters were not exercised against the real APIs; DOF (dof.gob.mx) fails TLS trust on this machine and is intentionally excluded (no certificate bypass); nonce-based CSP; malware scanning; shared rate limiter (in-memory); semantic (non-lexical) claim-evidence matching; local-store encryption at rest.
Verdict: NO-GO for production while persistent per-user isolation (RLS for uploads) is unvalidated.

## Addendum M004
New routes /api/studio/import, /api/studio/improve, /api/chronos/ics are behind guard() and in the production route check (19/19 blocked with bypass env). Exports run in the browser (no server disk). Visual signature is labelled not an advanced electronic signature. Cloud runtime never contacts Ollama. Supabase RLS for uploads still NOT validated; no service-role key was used or exposed.

## Addendum M005
Editor HTML sanitised (allowlist). Security Center shows real data only. Supabase anon+demo isolation validated live (27 checks). Two-user isolation NOT validated. See SECURITY_AUDIT_REPORT.md.

## Addendum M007
Two-user isolation verified on the real project (52 checks + cloud E2E); migrations 0005/0006 applied; zip-bomb guard; OCR disabled on Vercel; SSO protection off for the public demo only. See FINAL_GO_NO_GO.md for remaining blockers.

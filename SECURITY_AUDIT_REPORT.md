# SECURITY AUDIT REPORT - IXBAL AEGIS v1.0.0-rc.1 (MISSION 005)
Method: code review + automated tests + live probes with the publishable key only. `npm audit` = 0 vulnerabilities, which does NOT imply the application has none.

| ID | Area | Finding | Class | State |
|---|---|---|---|---|
| S1 | Isolation | Two-user RLS/Storage isolation (A vs B, signed URLs, cross-owner FK) is NOT validated against the live project: signup rejects test addresses and no pre-created users exist. The script supports it (`TEST_USER_A_*`/`TEST_USER_B_*`) | **HIGH (blocks general production)** | OPEN - exact blocker below |
| S2 | Persistence | Normal users have no cloud persistence; `/api/analyze` returns 503 outside local mode. Not a leak, but the product is not usable by real users on Vercel | **HIGH (blocks general production)** | OPEN |
| S3 | Migrations | Infra branch migration `0002_genesis_hardening` collided in number with `0002_demo_jury` and its blanket `REVOKE ALL` would strip grants from `demo_review_state`, `ai_usage`, `profiles`. Renumbered to `0005` and re-grants added. NOT applied to the live project (no DB admin access) | MEDIUM | FIXED in repo / NOT APPLIED |
| S4 | XSS | contentEditable editor assigned `innerHTML` from localStorage drafts and from model output (only `&` escaped) | MEDIUM | **FIXED**: allowlist `sanitizeHtml` on every assignment, plain-text paste, drop disabled; unit + E2E (poisoned draft: no handler runs) |
| S5 | CSP | `script-src 'unsafe-inline'` remains (Next inline bootstrap). Nonce-based CSP not done | MEDIUM | OPEN (mitigated: no user HTML is rendered unsanitised; `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`) |
| S6 | Upload size | Vercel body limit: default is 4 MB when `VERCEL` is set, shown in the UI. Direct-to-Storage upload NOT implemented | LOW | MITIGATED (conservative limit) |
| S7 | Routes | 19 private routes blocked in a production build even with the dev-bypass env set | - | PASS |
| S8 | Secrets | Tracked-file scan: only a fake key inside a redaction unit test; `.env*` ignored; no `NEXT_PUBLIC_` secrets; no service-role key was used | - | PASS |
| S9 | SSRF/TLS | All outbound HTTP via the HELIOS fetcher; no TLS bypass or `child_process`/`eval` in `src` (static test + grep). DOF stays unavailable | - | PASS |
| S10 | Redirects | No user-controlled redirect targets (grep) | - | PASS |
| S11 | Anonymous DB | anon cannot read/insert any table, list the bucket or call RPCs; demo user cannot write documents/storage, change `is_demo` or forge audit/security events (27 live checks, `docs/evidence/supabase-validation.json`) | - | PASS |
| S12 | Zip/archive bombs, resource exhaustion | Size cap + OCR page cap + rate limits exist; no decompression-bomb test for DOCX (zip) was run | LOW | NOT TESTED |
| S13 | CSRF/IDOR | Existing E2E: foreign ids 404, cross-origin writes 403 | - | PASS (local mode only) |
| S14 | Prompt injection | Documents treated as data, AI output schema-validated and quote-verified (M003 tests) | - | PASS (unit level) |

Not verified: cloud AI provider (no keys), OCR/PDF on a deployed Vercel runtime, signed-URL download flow (not implemented), orphan-file cleanup (not implemented).

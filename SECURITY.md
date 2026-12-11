# Security
Implemented (MISSION 001): security headers + CSP (inline scripts still allowed; nonce CSP pending), server-side auth gate, Zod validation on auth input, no user enumeration on password reset, dev bypass disabled in production, RLS written in SQL (untested).
NOT implemented yet: upload validation, rate limiting, CSRF review, prompt-injection defenses, audit writes, retention, SSRF guards. Do not claim otherwise.
Dependency audit: see TEST_REPORT.md.
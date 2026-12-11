# DEPLOYMENT REPORT
- Project: Vercel `ixbal-aegis` (team dyann1984s-projects, Hobby plan, no paid services). Region iad1.
- Preview URL (real): **https://ixbal-aegis-pwlbc8amd-dyann1984s-projects.vercel.app** - READY, anonymous access verified (HTTP 200).
- Earlier previews from this mission (superseded): ixbal-aegis-jtb95c7e2, ixbal-aegis-3jgvvjjt8 (failed: maxDuration > Hobby limit; fixed).
- Env (Preview): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_AUTH_GOOGLE=false, NEXT_PUBLIC_AUTH_MICROSOFT=false. No secrets set. AEGIS_DEV_BYPASS_AUTH not set.
- Note: `vercel link` added a VERCEL_OIDC_TOKEN to the git-ignored `.env.local` (not committed, not in the deployment).
- Deployment protection: SSO protection turned OFF for this project (so the jury needs no Vercel account). Re-enable with `vercel project protection enable ixbal-aegis --sso` to restrict.
- Limits: upload 4 MB; function max 300 s; OCR unavailable; Supabase Auth Site URL/redirects not configured for sign-up e-mails (e-mail/password login works).
- Not promoted to production (no `--prod` was run).

# Test report (observed results only)
2026-12-11, Node v24.22.3, Windows 11:
- `npm run lint`: pass (0 errors).
- `npm run typecheck` (tsc --noEmit): pass.
- `npm test` (vitest): 3 files, 6 tests passed (i18n parity, env/OAuth gating, dev-bypass in prod, demo doc markers).
- `npm run build`: pass, 14 routes.
- Manual visual check in browser of /login and /dashboard (dev bypass): rendered correctly.
Not run: Playwright E2E, RLS tests (no Supabase), npm audit (see below), accessibility audit.- `npm audit`: found 0 vulnerabilities (2026-12-11).

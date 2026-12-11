# Architecture (MISSION 001)
- `src/app/(public)`: `/`, `/login`, `/register`, `/demo` (no auth).
- `src/app/(app)`: private routes; `layout.tsx` calls `requireUser()` (server-side `supabase.auth.getUser()`), redirects to `/login` otherwise.
- `src/lib/env.ts`: public config via Zod; OAuth buttons enabled only if configured. `AEGIS_DEV_BYPASS_AUTH` is forced off in production.
- `src/lib/i18n.ts`: es/en dictionaries (es default), language stored in a `lang` cookie via a server action.
- `src/lib/demo-document.ts`: synthetic document + ground-truth error key.
- `supabase/migrations/0001_genesis_schema.sql`: 14 tables, owner-scoped RLS, private `documents` bucket. NOT yet applied/tested against a live database.
- Planned (see TASKS.md): `src/agents/*` (typed contracts, one module each), `src/providers/*` (Claude/Gemini/Ollama adapters), pipeline in `src/pipeline`.
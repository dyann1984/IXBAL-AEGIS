# JURY ACCESS
- Entry: the **/demo** option on the login screen opens an isolated demo session without registration (verified by E2E "demo mode works without registration": real pipeline, accept a change, export a report).
- The demo uses synthetic documents only, cannot upload or store documents (database policies verified live), has a database-enforced daily AI quota, and shows its limits on screen.
- No administrative account or secret is needed or provided. The shared demo credentials live in the public source (`src/lib/demo.ts`) by design and give access to nothing private.
- Not yet deployed: the jury URL will exist only after an authorised Vercel Preview. Until then run `npm run dev` (local mode) - see README.

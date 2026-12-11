# Decisions
- D1: Repo scaffolded with create-next-app 16.5.1 (npm, src dir, Tailwind 4). No code from earlier IXBAL/HELIOS/TOMIN/OLYMPUS projects was used.
- D2: Private routes show "planned" pages rather than fake data; /demo shows only the synthetic doc and its error key.
- D3: `@types/node@24` to satisfy vitest 5 peer range.
- D4: Hackathon rules were NOT provided to the agent; compliance with start dates/reference-asset rules must be confirmed by the team (see MISSION_CONTROL.md).

- D5 (M003): Default local model = qwen3:4b-instruct-2507-q4_K_M (measured, eval/model-probe.json): the only installed candidate that found the contradiction, the missing annex and the unilateral clause with correct locations; 3B/1.5B models produced fewer or invented locations. ~100-160 s per analysis on a 4 GB GPU.
- D6 (M003): Official source = Camara de Diputados "Leyes Federales Vigentes" (live index parsed, no invented endpoints). DOF excluded (TLS trust failure, never bypassed). SCJN/OJN hosts are on the allowlist but have no connector yet.
- D7 (M003): A search that finds nothing is "not-found" (UNSUPPORTED, explicitly not proof of nonexistence). "confirmed-nonexistent" is only emitted when the law text was retrieved and the article number exceeds its last article.
- D8 (M003): AI findings are never VERIFIED; model output is accepted only through Zod schemas and verbatim-quote location checks.
- D9 (M003): A parallel session (jury demo, P7) edits this same branch/tree (src/demo, src/store/index.ts, demo auth). M003 code integrates with its facade (chat uses loadAnalysisFor + consumeAiQuota) and never edits its files.

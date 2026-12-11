# SUBMISSION PACKAGE (draft; nothing invented)
**Product**: IXBAL AEGIS - preventive legal-intelligence workstation: analyses a contract before signing, flags contradictions, wrong legal references, risk clauses and dates, backs findings with official sources (HELIOS) and lets a human approve corrections and export the corrected document. Not certified legal advice.
**Problem / solution / innovation**: documents are checked by specialised deterministic agents (X-RAY, CHRONOS, KIN, BALAM, AH TZ'IB, AEGIS) with verbatim-quote verification, a red-team audit, human approval and untouched originals (SHA-256). Generative AI is optional, consented and always labelled; no AI is simulated.
**Tech**: Next.js 16, React 19, TypeScript, Supabase (Auth/Postgres RLS/Storage), pdf-lib, docx, mammoth, pdf.js, tesseract OCR, Ollama (local only), Vercel.
**Observed metrics**: deterministic benchmark (36 synthetic docs): P 0.971, R 0.828, F1 0.894 (MISSION 003); tests: 112 unit, 15 E2E, 27 Supabase checks, 19 routes protected.
**Limitations**: see FINAL_GO_NO_GO.md and FINAL_SECURITY_CERTIFICATION.md.
**To fill by the team**: repository URL (no remote configured in this checkout), demo URL (none yet), screenshots (docs/screenshots), hackathon rule verification, team names.
**Guion ES (3 min)**: 1) "IXBAL AEGIS revisa tu contrato antes de que lo firmes." 2) Abrir /demo y analizar el expediente. 3) Mostrar agentes y hallazgos. 4) Abrir la evidencia oficial de una referencia legal incorrecta. 5) Aceptar la corrección (aprobación humana). 6) Doc Studio: comparar y exportar el PDF corregido. 7) Seguridad: SHA-256 del original y límites. Cierre: "Orientación preventiva, no asesoría jurídica."
**Script EN (3 min)**: same steps - "IXBAL AEGIS reviews your contract before you sign it..." ending "Preventive guidance, not legal advice."

## M007 update
- Demo URL: https://ixbal-aegis-pwlbc8amd-dyann1984s-projects.vercel.app
- Repository URL: NOT AVAILABLE (no git remote configured)
- Commit: see git log of release/ixbal-aegis-v1 (tag v1.0.0-rc.3)
- Screenshots (real, from the deployed URL): docs/screenshots/cloud-jury-*.png, cloud-01/02
- Tests: vitest 112/3 skipped, playwright 15/1 skipped local + 6 cloud, Supabase 52/52, prod routes 19/19
- Hackathon rules: NOT verified (not provided).

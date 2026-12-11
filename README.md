# IXBAL AEGIS — El escudo inteligente de la justicia

Preventive multi-agent legal-intelligence platform (**Next.js 16, TypeScript, Tailwind 4, Supabase, Obsidian Premium UI**). Built from scratch for the Legal AI Hackathon.

## Status — Trinity Release (`release/ixbal-aegis-obsidian-final`)
- **Functional Core (Claude Code M001–M007)**: Document ingestion (PDF/DOCX/TXT/JPG/PNG), 9 deterministic/hybrid agents (`IXBAL CORE`, `X-RAY`, `KIN`, `BALAM`, `CHRONOS`, `AH TZ'IB`, `HELIOS`, `RED TEAM`, `AEGIS`), Doc Studio (PDF/DOCX export, PDF merge/rotate/split, Legal Diff), CHRONOS calendar + `.ics`, Security Center, Supabase Auth + RLS + cloud persistence.
- **Visual Experience (Antigravity UI 001–002)**: Obsidian Premium identity (`#080B10` / `#10141C` / `#C6A15B` / `#35C6A0` / `#F5F1E8`), self-hosted `Cinzel`/`Geist`/`Geist Mono`, Mesoamerican pyramid backdrop, Bento Grid Command Center, reusable `AgentCard`/`RiskGauge`, bottom-right floating `IXBAL` assistant, bilingual ES/EN.
- **Independent Audit (Codex Final 001–002)**: Certified in [RELEASE_FINAL_REPORT.md](RELEASE_FINAL_REPORT.md), [FINAL_SECURITY_REPORT.md](FINAL_SECURITY_REPORT.md), and [RELEASE_CERTIFICATION.md](RELEASE_CERTIFICATION.md).

## Run Locally
```bash
npm install
copy .env.example .env.local   # fill Supabase values; set AEGIS_DEV_BYPASS_AUTH=true only for local dev
npm run dev
npm run lint && npm run typecheck && npm test && npm run build
```

## Jury Demo
- Walkthrough (max 3 min): [JURY_WALKTHROUGH.md](JURY_WALKTHROUGH.md)
- Demo access & credentials: [JURY_ACCESS.md](JURY_ACCESS.md)
- Verdicts: **PUBLIC DEMO / JURY: GO** · **GENERAL PRODUCTION: NO-GO (pending items in FINAL_GO_NO_GO.md & RELEASE_FINAL_REPORT.md)**

> IXBAL AEGIS does not replace a legal professional and does not guarantee judicial outcomes.

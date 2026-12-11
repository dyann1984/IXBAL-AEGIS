# FINAL SECURITY REPORT — IXBAL AEGIS (MISSION FINAL 001)

**Auditor**: Auditoría Independiente (Codex)  
**Worktree de auditoría**: `L:\IXBAL AEGIS-audit`  
**Rama / Commit auditado**: `agent/codex/final-audit` desde `b324804` (`agent/antigravity/obsidian-integration`, base `d18a4fd`)  
**Modo**: Solo lectura (sin modificar código de aplicación ni credenciales; sin migraciones remotas).

---

## 1. Resumen Ejecutivo de Seguridad
El candidato `b324804` implementa controles sólidos en profundidad: protección de rutas privadas en servidor con bypass de desarrollo inerte en producción (`19/19` rutas bloqueadas en `next start`), CSRF por origen, rate limiting por usuario/bucket, validación binaria de archivos (`magic bytes`), integridad `SHA-256` con original inmutable, aislamiento SSRF en `HELIOS`, y tratamiento de documentos como datos no confiables frente a *prompt injection*.

Sin embargo, la auditoría identificó **2 brechas reales** respecto al avance posterior de Claude (`30df41f` en `release/ixbal-aegis-v1`) que impiden certificar `b324804` tal como está para despliegue directo en Vercel sin autorización de corrección.

---

## 2. Matriz de Verificación de Seguridad (P2)

| Control | Estado en `b324804` | Evidencia verificada |
|---|---|---|
| Ausencia de bypass auth en producción | **PASS** | `devBypassAuth()` exige `NODE_ENV !== "production"`; `scripts/check-prod-routes.mjs` bloqueó **19/19** rutas privadas (`307 -> /login`, `401` en APIs) con `AEGIS_DEV_BYPASS_AUTH=true`. |
| RLS y aislamiento entre usuarios | **PASS (Demo)** / **GAP (Cloud M007)** | `e2e-demo/jury.spec.ts` (4/4) verifica RLS real en Supabase para la cuenta demo. Para usuarios normales en nube, `30df41f` corrigió `cloud.ts` (`contentType: a.mime`) y `0006_user_analyses.sql`. |
| Secretos expuestos / Service Role | **PASS** | `src/lib/env.ts` solo expone `NEXT_PUBLIC_*` al navegador; `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` son server-only. |
| Inyección SQL | **PASS** | Consultas parametrizadas vía SDK de Supabase; sin SQL dinámico concatenado. |
| XSS | **PASS** | Escapado nativo de React; `StudioView` sanitiza borradores (`sanitizeHtml`); `e2e/mission5.spec.ts` verificó neutralización de `<img onerror>`, `<script>`, `onclick` (`0` nodos ejecutables). |
| CSRF | **PASS** | `src/lib/api.ts` `guard(..., { mutating: true })` valida `origin` contra `host` (`403` si difieren o falta `origin`). |
| IDOR | **PASS** | `loadAnalysisFor(user, id)` acotado por propietario; IDs ajenos o inválidos retornan `404`. |
| Prompt Injection documental | **PASS** | Documentos envueltos en bloque de datos no confiable; salida de IA validada con Zod; citas inventadas descartadas; hallazgos IA nunca `VERIFIED`; `AEGIS` detecta texto de inyección. |
| Integridad SHA-256 y original | **PASS** | Validación de magic bytes/MIME/extensión (`ingest.ts`), límite `AEGIS_MAX_UPLOAD_MB`, original inmutable (`upsert: false`). |
| SSRF / TLS | **PASS** | `src/helios/ssrf.ts` y `fetcher.ts`: allowlist HTTPS, bloqueo de IPs privadas en DNS/redirecciones, nunca omite errores TLS (`dof.gob.mx` excluido). |
| Rate Limiting | **PASS (con nota)** | `src/lib/ratelimit.ts` activo por usuario/bucket (`429` + `Retry-After`). Nota: almacenamiento en memoria (por instancia en serverless). |
| Protección usuario Demo | **PASS** | Demo aislada: `403` en cargas/mutaciones base; solo lectura de casos base; cuota diaria en Postgres. |
| Auditoría de dependencias | **PASS** | `npm audit --omit=dev`: **0 vulnerabilidades**. |

---

## 3. Vulnerabilidades / Brechas Pendientes (Documentadas antes de corregir)
1. **Ausencia de cierre de sesión (Logout) en `b324804`** *(GAP funcional/seguridad de sesión)*: `b324804` no incluye `/api/auth/logout` ni `LogoutButton.tsx` (introducidos posteriormente por Claude en `30df41f`).
2. **Incompatibilidad parcial en Vercel (`b324804`)**:
   - `src/app/api/analyze/route.ts` define `maxDuration = 1200` (excede el límite de 300s de Vercel Hobby) y no desactiva OCR en nube (`!process.env.VERCEL`), donde `tesseract.js` + `@napi-rs/canvas` exceden el timeout en pruebas en la nube según `30df41f`.
   - `src/store/cloud.ts` sube `original.bin` con `contentType: "application/octet-stream"` en lugar de `a.mime`, incompatible con la política `allowed_mime_types` del bucket en `0005`/`0006`.
   - Falta `.vercelignore` (añadido en `30df41f`).
3. **Endurecimiento pendiente (aceptado para fase hackathon, tracked en `SECURITY.md`)**:
   - CSP con `'unsafe-inline'` en `script-src`/`style-src` (pendiente nonce CSP).
   - Rate limiter en memoria (no distribuido entre réplicas serverless).
   - Escaneo antivirus externo no integrado.

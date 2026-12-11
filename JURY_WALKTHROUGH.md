# IXBAL AEGIS — Recorrido de Demostración para el Jurado (Máx. 3 Minutos)

**URL de acceso**: `/login` (o `/demo` para acceso directo sin sesión)  
**Cuenta Demo (Supabase real)**: botón **"Acceder a la demo"** en `/login` (sin bypass de desarrollo; sesión real aislada por RLS).

---

## 0:00 – 0:30 · Identidad y Acceso Seguro (`/login`)
1. Mostrar la escena prehispánica **Obsidian Premium** (`#080B10` / `#C6A15B` / `#35C6A0`) y el logotipo **IXBAL AEGIS** con la balanza integrada.
2. Cambiar el selector **ES / EN** en la esquina superior derecha para demostrar soporte bilingüe inmediato.
3. Hacer clic en **"Acceder a la demo"** (`data-testid="demo-access"`). Confirmar que entra al Centro de Mando con el banner de cuenta de demostración.

## 0:30 – 1:15 · Centro de Mando Bento Grid (`/dashboard` y `/agents`)
1. Recorrer el **Bento Grid**:
   - **Índice de Riesgo** (`RiskGauge` orientativo, nunca vinculante).
   - **Expedientes de demostración** 100 % ficticios calculados en vivo.
   - **Integridad Documental** (`SHA-256` del original inmutable), **Alertas e inconsistencias**, **IXBAL CHRONOS** y **Estado de Seguridad**.
2. Abrir **Agentes IXBAL** (`/agents`): mostrar el flujo (`Documento → IXBAL CORE → 6 Agentes en paralelo → HELIOS → RED TEAM → Revisión humana`) y las 9 tarjetas reales (`AgentCard`) con métricas de ejecuciones reales.

## 1:15 – 2:15 · Revisión Jurídica, Evidencias y Chatbot (`/review/[id]`)
1. Abrir un expediente desde el Dashboard o **Mis documentos** (`/documents`).
2. Seleccionar un hallazgo en la lista (ej. `agreement-error` o `legal-citation`) y mostrar la cadena auditable de 5 pasos: **Original → Error → Evidencia → Corrección → Validación humana**.
3. Editar o aceptar una propuesta (**Aceptar**).
4. Abrir el asistente flotante **IXBAL** (esquina inferior derecha; nunca en el menú lateral), hacer una pregunta sobre el hallazgo y mostrar su respuesta con fuentes y abstención honesta ante preguntas sin respaldo. Minimizarlo para mostrar que no obstruye el trabajo.

## 2:15 – 3:00 · Doc Studio, CHRONOS y Seguridad (`/studio`, `/chronos`, `/security`)
1. Abrir **Doc Studio** (`/studio?id=<id>`): mostrar **Diff Jurídico**, cargar versión corregida y exportar **PDF / DOCX** manteniendo el original intacto.
2. Abrir **Cronograma** (`/chronos`): mostrar el calendario mensual con fechas documentales provisionales y el botón **Exportar calendario (.ics)**.
3. Cerrar en **Seguridad AEGIS** (`/security`): mostrar únicamente hechos observables (hashes `SHA-256`, cuota de IA en base de datos, controles SSRF/CSRF y ausencia de contadores falsos).

## 3:00 · Cierre de sesión seguro
- Hacer clic en **Cerrar sesión** (`data-testid="logout"`) en la barra lateral para validar el cierre real de sesión vía `/api/auth/logout` y retorno a `/login`.
